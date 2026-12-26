/**
 * Group orders: a host shares a link, each friend adds dishes, the host pays. A dish is checked
 * against the diet and allergies of the person it is for, when added and again when ordered.
 */
import { createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { HIGH_VALUE_THRESHOLD, MAX_QUANTITY, type Order, type Quote } from '@twiggy/contracts';
import { AppError, type Database } from '@twiggy/service-kit';
import { and, asc, eq, sql } from 'drizzle-orm';
import { config } from '../../config.js';
import { OrdersService } from '../../orders/rules/orders.service.js';
import { type Caller, DB, eaters, quote } from '../../shared/store/clients.js';
import * as schema from '../../shared/store/schema.js';

const { groups, groupItems, orders, orderEvents } = schema;
const OPEN_HOURS = 2;
const MAX_LINES = 30;
const hash = (text: string) => createHash('sha256').update(text).digest('hex');

type Group = typeof groups.$inferSelect;
type Line = typeof groupItems.$inferSelect;

@Injectable()
export class GroupsService {
  constructor(
    @Inject(DB) private readonly db: Database<typeof schema>,
    @Inject(OrdersService) private readonly orders: OrdersService,
  ) {}

  private person(who: Caller) {
    if (who.user.approval_required)
      throw new AppError('FORBIDDEN', 'Group orders are for people, on the Twiggy Genie website.');
  }

  private async find(who: Caller, code: string): Promise<Group> {
    const [group] = await this.db.select().from(groups).where(eq(groups.code, code));
    if (!group || (group.expiresAt < new Date() && !group.orderId))
      throw new AppError('NOT_FOUND', 'That group order does not exist or has ended.');
    if (group.city !== who.user.city)
      throw new AppError('OUT_OF_CITY', `This group order is in ${group.city}.`);
    return group;
  }

  private lines(code: string): Promise<Line[]> {
    return this.db
      .select()
      .from(groupItems)
      .where(eq(groupItems.code, code))
      .orderBy(asc(groupItems.addedAt));
  }

  /** Every line priced now, each against its own eater's current profile. */
  private async price(who: Caller, lines: Line[]): Promise<Quote> {
    const { eaters: people } = await eaters([...new Set(lines.map((line) => line.userId))]);
    return quote(
      who,
      lines.map((line) => {
        const eater = people.find((p) => p.id === line.userId);
        if (!eater) throw new AppError('CART_CHANGED', 'Someone in the group is no longer there.');
        return {
          dish_id: line.dishId,
          quantity: line.quantity,
          eater: { diet: eater.diet, allergens: eater.allergens },
        };
      }),
    );
  }

  async create(who: Caller) {
    this.person(who);
    const code = randomBytes(12).toString('base64url');
    await this.db.insert(groups).values({
      code,
      hostId: who.user.sub,
      city: who.user.city,
      expiresAt: new Date(Date.now() + OPEN_HOURS * 3_600_000),
    });
    return this.view(who, code);
  }

  async view(who: Caller, code: string) {
    this.person(who);
    const group = await this.find(who, code);
    const lines = await this.lines(code);
    const priced = lines.length > 0 ? await this.price(who, lines) : null;
    return {
      code,
      city: group.city,
      host: group.hostId === who.user.sub,
      restaurant: priced?.restaurant ?? null,
      items: lines.map((line, index) => ({
        dish_id: line.dishId,
        name: priced!.items[index]!.name,
        quantity: line.quantity,
        line_total: priced!.items[index]!.line_total,
        member: line.memberName,
        mine: line.userId === who.user.sub,
        problems: priced!.items[index]!.blocked_by.map((block) => block.message),
      })),
      total: priced?.total ?? 0,
      eta_minutes: priced?.eta_minutes ?? null,
      order_id: group.hostId === who.user.sub ? group.orderId : null,
      placed: group.orderId !== null,
    };
  }

  /** Sets how many of a dish the caller wants; 0 removes it. */
  async set(who: Caller, code: string, dishId: string, quantity: number) {
    this.person(who);
    const group = await this.find(who, code);
    if (group.orderId) throw new AppError('CONFIRMATION_USED', 'This group order is placed.');
    const mine = and(
      eq(groupItems.code, code),
      eq(groupItems.userId, who.user.sub),
      eq(groupItems.dishId, dishId),
    );
    if (quantity === 0) await this.db.delete(groupItems).where(mine);
    else {
      if (quantity > MAX_QUANTITY)
        throw new AppError('VALIDATION_FAILED', `At most ${MAX_QUANTITY} of one dish.`);
      const priced = await quote(who, [{ dish_id: dishId, quantity }]);
      const block = priced.items[0]!.blocked_by[0];
      if (block) throw new AppError(block.code, block.message);
      const lines = await this.lines(code);
      if (lines.length >= MAX_LINES)
        throw new AppError('VALIDATION_FAILED', 'This group order is full.');
      if (group.restaurantId && lines.length > 0 && group.restaurantId !== priced.restaurant.id)
        throw new AppError('DIFFERENT_RESTAURANT', 'A group order is from one restaurant.');
      await this.db
        .update(groups)
        .set({ restaurantId: priced.restaurant.id })
        .where(eq(groups.code, code));
      await this.db
        .insert(groupItems)
        .values({
          code,
          userId: who.user.sub,
          memberName: who.user.name || 'Friend',
          dishId,
          quantity,
        })
        .onConflictDoUpdate({
          target: [groupItems.code, groupItems.userId, groupItems.dishId],
          set: { quantity },
        });
    }
    await this.db
      .update(groups)
      .set({ version: sql`${groups.version} + 1` })
      .where(eq(groups.code, code));
    return this.view(who, code);
  }

  private async hostOnly(who: Caller, code: string) {
    this.person(who);
    const group = await this.find(who, code);
    if (group.hostId !== who.user.sub)
      throw new AppError('FORBIDDEN', 'Only the person who started the group can order it.');
    return group;
  }

  private async checked(who: Caller, code: string) {
    const lines = await this.lines(code);
    if (lines.length === 0) throw new AppError('CART_EMPTY', 'Nobody has added a dish yet.');
    const priced = await this.price(who, lines);
    const block = priced.items.flatMap((line) => line.blocked_by)[0];
    if (block) throw new AppError(block.code, block.message);
    return { lines, priced };
  }

  async preview(who: Caller, code: string) {
    const group = await this.hostOnly(who, code);
    const { priced } = await this.checked(who, code);
    const id = `cnf_${randomBytes(24).toString('base64url')}`;
    await this.db
      .update(groups)
      .set({
        confirmation: {
          hash: hash(id),
          version: group.version,
          total: priced.total,
          challenged: false,
          expiresAt: new Date(Date.now() + config.CONFIRMATION_TTL_SECONDS * 1000).toISOString(),
        },
      })
      .where(eq(groups.code, code));
    const budget = who.user.budget;
    return {
      confirmation_id: id,
      total: priced.total,
      delivery_address: who.user.location.label,
      over_budget: budget !== null && priced.total > budget,
      requires_high_value_approval: priced.total > HIGH_VALUE_THRESHOLD,
    };
  }

  /** The host's yes. Above ₹2,000 a second yes is needed, as for any order. */
  async place(who: Caller, code: string, confirmationId: string, approve: boolean): Promise<Order> {
    const group = await this.hostOnly(who, code);
    const open = group.confirmation;
    if (group.orderId) throw new AppError('CONFIRMATION_USED', 'This group order is placed.');
    if (!open || open.hash !== hash(confirmationId))
      throw new AppError('CONFIRMATION_INVALID', 'Review the group order again.');
    if (new Date(open.expiresAt) < new Date())
      throw new AppError('CONFIRMATION_EXPIRED', 'That review expired. Review it again.');
    const { priced } = await this.checked(who, code);
    if (group.version !== open.version || priced.total !== open.total)
      throw new AppError('CART_CHANGED', 'Someone changed the order. Review it again.');
    if (priced.total > HIGH_VALUE_THRESHOLD && !(approve && open.challenged)) {
      await this.db
        .update(groups)
        .set({ confirmation: { ...open, challenged: true } })
        .where(eq(groups.code, code));
      throw new AppError(
        'HIGH_VALUE_APPROVAL_REQUIRED',
        `₹${priced.total} is above ₹${HIGH_VALUE_THRESHOLD}. Approve this amount to order.`,
        { total: priced.total },
      );
    }
    const orderId = await this.db.transaction(async (tx) => {
      const [locked] = await tx.select().from(groups).where(eq(groups.code, code)).for('update');
      if (!locked || locked.orderId || locked.version !== open.version)
        throw new AppError('CART_CHANGED', 'Someone changed the order. Review it again.');
      const [order] = await tx
        .insert(orders)
        .values({
          userId: who.user.sub,
          restaurantId: priced.restaurant.id,
          restaurantName: priced.restaurant.name,
          total: priced.total,
          status: 'PLACED',
          items: priced.items.map(({ blocked_by: _, ...line }) => line),
          deliveryAddress: who.user.location.label,
          etaMinutes: priced.eta_minutes,
          nextTransitionAt: new Date(Date.now() + config.SIMULATOR_STAGE_SECONDS * 1000),
        })
        .returning({ id: orders.id });
      await tx.insert(orderEvents).values({ orderId: order!.id, status: 'PLACED' });
      await tx
        .update(groups)
        .set({ orderId: order!.id, confirmation: null })
        .where(eq(groups.code, code));
      return order!.id;
    });
    return this.orders.get(who.user.sub, orderId);
  }
}
