import { Inject, Injectable } from '@nestjs/common';
import {
  addressRequestSchema,
  type City,
  evalTokenRequestSchema,
  type Profile,
  profileUpdateSchema,
  signupRequestSchema,
  type UserContext,
} from '@twiggy/contracts';
import { AppError, type Database, privateKeyFrom, signAssertion } from '@twiggy/service-kit';
import { and, asc, desc, eq, gt, inArray, isNull, sql } from 'drizzle-orm';
import type { z } from 'zod';
import { config } from '../../config.js';
import * as schema from '../store/schema.js';
import { hashPassword, hashToken, newToken, verifyPassword } from './credentials.js';
import { deliveryLocation, normaliseProfile } from './profile.js';

export const DB = Symbol('database');
export type Scope = 'session' | 'eval' | 'assistant';
const { users, profiles, addresses, tokens } = schema;
const MAX_ADDRESSES = 10;

@Injectable()
export class AccountsService {
  private readonly signingKey = privateKeyFrom(config.ASSERTION_PRIVATE_KEY);
  /** Compared against when an email is unknown, so both failures take the same time. */
  private readonly decoyHash = hashPassword(newToken());

  constructor(@Inject(DB) private readonly db: Database<typeof schema>) {}

  private async createUser(
    profile: ReturnType<typeof normaliseProfile>,
    account: { email?: string; passwordHash?: string; name?: string },
  ): Promise<string> {
    return this.db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values(account)
        .onConflictDoNothing({ target: users.email })
        .returning({ id: users.id });
      if (!user) throw new AppError('EMAIL_TAKEN', 'That email is registered. Sign in instead.');
      await tx.insert(profiles).values({ userId: user.id, ...profile });
      return user.id;
    });
  }

  private async issueToken(userId: string, scope: Scope): Promise<string> {
    const token = newToken();
    const expiresAt = new Date(Date.now() + config.TOKEN_TTL_DAYS * 86_400_000);
    await this.db.insert(tokens).values({ hash: hashToken(token), userId, scope, expiresAt });
    return token;
  }

  async evalToken(input: z.infer<typeof evalTokenRequestSchema>) {
    const userId = await this.createUser(normaliseProfile(input), { name: 'Evaluation user' });
    return { token: await this.issueToken(userId, 'eval') };
  }

  async signup(input: z.infer<typeof signupRequestSchema>) {
    const userId = await this.createUser(normaliseProfile(input), {
      email: input.email.toLowerCase(),
      passwordHash: await hashPassword(input.password),
      name: input.name,
    });
    return { token: await this.issueToken(userId, 'session'), profile: await this.profile(userId) };
  }

  async login(email: string, password: string) {
    const [user] = await this.db.select().from(users).where(eq(users.email, email.toLowerCase()));
    const ok = await verifyPassword(password, user?.passwordHash ?? (await this.decoyHash));
    if (!user || !ok) throw new AppError('UNAUTHENTICATED', 'Email or password is wrong.');
    return {
      token: await this.issueToken(user.id, 'session'),
      profile: await this.profile(user.id),
    };
  }

  async logout(token: string) {
    await this.db
      .update(tokens)
      .set({ revokedAt: new Date() })
      .where(eq(tokens.hash, hashToken(token)));
  }

  /** A token to hand to an outside assistant. Making a new one ends the old one. */
  async connectAssistant(userId: string) {
    await this.disconnectAssistant(userId);
    return { token: await this.issueToken(userId, 'assistant') };
  }

  async disconnectAssistant(userId: string) {
    await this.db
      .update(tokens)
      .set({ revokedAt: new Date() })
      .where(
        and(eq(tokens.userId, userId), eq(tokens.scope, 'assistant'), isNull(tokens.revokedAt)),
      );
  }

  /** The user behind a bearer token and what kind of token it is, or a refusal. */
  async authenticate(token: string): Promise<{ userId: string; scope: Scope }> {
    const [row] = await this.db
      .select({ userId: tokens.userId, scope: tokens.scope })
      .from(tokens)
      .where(
        and(
          eq(tokens.hash, hashToken(token)),
          isNull(tokens.revokedAt),
          gt(tokens.expiresAt, new Date()),
        ),
      );
    if (!row)
      throw new AppError('UNAUTHENTICATED', 'The token is unknown or expired. Get a new one.');
    return row;
  }

  async profile(userId: string): Promise<Profile> {
    const [row] = await this.db
      .select({
        id: users.id,
        name: users.name,
        diet: profiles.diet,
        allergens: profiles.allergens,
        city: profiles.city,
        budget: profiles.budget,
        version: profiles.version,
      })
      .from(profiles)
      .innerJoin(users, eq(users.id, profiles.userId))
      .where(eq(profiles.userId, userId));
    if (!row) throw new AppError('NOT_FOUND', 'No profile for this user.');
    return row as Profile;
  }

  async updateProfile(userId: string, input: z.infer<typeof profileUpdateSchema>) {
    const profile = normaliseProfile(input);
    await this.db.transaction(async (tx) => {
      // The version moves on every change, which voids open order confirmations.
      await tx
        .update(profiles)
        .set({ ...profile, version: sql`${profiles.version} + 1` })
        .where(eq(profiles.userId, userId));
      if (input.name) await tx.update(users).set({ name: input.name }).where(eq(users.id, userId));
    });
    return this.profile(userId);
  }

  async listAddresses(userId: string) {
    const rows = await this.db
      .select()
      .from(addresses)
      .where(eq(addresses.userId, userId))
      .orderBy(desc(addresses.isDefault), asc(addresses.createdAt));
    return rows.map((a) => ({
      id: a.id,
      label: a.label,
      line: a.line,
      lat: a.lat,
      lng: a.lng,
      is_default: a.isDefault,
    }));
  }

  async addAddress(userId: string, input: z.infer<typeof addressRequestSchema>) {
    const existing = await this.listAddresses(userId);
    if (existing.length >= MAX_ADDRESSES)
      throw new AppError('VALIDATION_FAILED', `Keep at most ${MAX_ADDRESSES} addresses.`);
    await this.db.insert(addresses).values({ userId, ...input, isDefault: existing.length === 0 });
    await this.touchProfile(userId);
    return this.listAddresses(userId);
  }

  async makeDefault(userId: string, addressId: string) {
    await this.db.transaction(async (tx) => {
      const mine = eq(addresses.userId, userId);
      const [found] = await tx
        .select({ id: addresses.id })
        .from(addresses)
        .where(and(mine, eq(addresses.id, addressId)));
      if (!found) throw new AppError('NOT_FOUND', 'No such address.');
      await tx.update(addresses).set({ isDefault: false }).where(mine);
      await tx.update(addresses).set({ isDefault: true }).where(eq(addresses.id, addressId));
    });
    await this.touchProfile(userId);
    return this.listAddresses(userId);
  }

  async removeAddress(userId: string, addressId: string) {
    await this.db
      .delete(addresses)
      .where(and(eq(addresses.userId, userId), eq(addresses.id, addressId)));
    await this.touchProfile(userId);
    return this.listAddresses(userId);
  }

  private async touchProfile(userId: string) {
    await this.db
      .update(profiles)
      .set({ version: sql`${profiles.version} + 1` })
      .where(eq(profiles.userId, userId));
  }

  /** Just enough to check a group order line again: name, diet and allergies. */
  async eaters(ids: string[]) {
    const rows = await this.db
      .select({
        id: users.id,
        name: users.name,
        diet: profiles.diet,
        allergens: profiles.allergens,
      })
      .from(profiles)
      .innerJoin(users, eq(users.id, profiles.userId))
      .where(inArray(users.id, ids));
    return { eaters: rows };
  }

  /** What the other services are allowed to know about this request's user. */
  async introspect(token: string): Promise<{ assertion: string; context: UserContext }> {
    const { userId, scope } = await this.authenticate(token);
    const profile = await this.profile(userId);
    const [address] = await this.listAddresses(userId);
    const usable = address?.is_default ? address : undefined;
    const context = {
      sub: userId,
      name: profile.name,
      diet: profile.diet,
      allergens: profile.allergens,
      city: profile.city,
      budget: profile.budget,
      profile_version: profile.version,
      location: deliveryLocation(profile.city as City, usable),
      approval_required: scope === 'assistant',
    };
    const assertion = signAssertion(context, this.signingKey);
    return { assertion, context: { ...context, exp: Math.floor(Date.now() / 1000) + 60 } };
  }
}
