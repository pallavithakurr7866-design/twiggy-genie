import {
  createHmac,
  createPrivateKey,
  createPublicKey,
  type KeyObject,
  sign,
  timingSafeEqual,
  verify,
} from 'node:crypto';
import { type UserContext, userContextSchema } from '@twiggy/contracts';
import { AppError } from './errors.js';

/**
 * Identity signs who the user is and what they may eat. Other services verify with the public
 * key, so none of them can invent or widen a profile.
 */
export const USER_HEADER = 'x-user-assertion';
export const SERVICE_HEADER = 'x-service-token';
const ASSERTION_SECONDS = 60;
const SERVICE_SKEW_SECONDS = 60;

const now = () => Math.floor(Date.now() / 1000);

export const privateKeyFrom = (base64: string): KeyObject =>
  createPrivateKey({ key: Buffer.from(base64, 'base64'), format: 'der', type: 'pkcs8' });
export const publicKeyFrom = (base64: string): KeyObject =>
  createPublicKey({ key: Buffer.from(base64, 'base64'), format: 'der', type: 'spki' });

export function signAssertion(context: Omit<UserContext, 'exp'>, key: KeyObject): string {
  const payload = Buffer.from(
    JSON.stringify({ ...context, exp: now() + ASSERTION_SECONDS }),
  ).toString('base64url');
  return `${payload}.${sign(null, Buffer.from(payload), key).toString('base64url')}`;
}

export function verifyAssertion(value: string | undefined, key: KeyObject): UserContext {
  const fail = () => new AppError('UNAUTHENTICATED', 'Sign in again: the session is not valid.');
  const [payload, signature, extra] = (value ?? '').split('.');
  if (!payload || !signature || extra !== undefined) throw fail();
  if (!verify(null, Buffer.from(payload), key, Buffer.from(signature, 'base64url'))) throw fail();
  const context = userContextSchema.parse(JSON.parse(Buffer.from(payload, 'base64url').toString()));
  if (context.exp < now()) throw fail();
  return context;
}

const mac = (secret: string, text: string) =>
  createHmac('sha256', secret).update(text).digest('base64url');

/** Proof that a call to an internal route came from one of our services. */
export function serviceToken(secret: string): string {
  const time = String(now());
  return `${time}.${mac(secret, time)}`;
}

export function requireServiceToken(value: string | undefined, secret: string): void {
  const [time, signature] = (value ?? '').split('.');
  const given = Buffer.from(signature ?? '');
  const wanted = Buffer.from(mac(secret, time ?? ''));
  const fresh = Math.abs(now() - Number(time)) <= SERVICE_SKEW_SECONDS;
  if (!fresh || given.length !== wanted.length || !timingSafeEqual(given, wanted))
    throw new AppError('UNAUTHENTICATED', 'This route is internal.');
}

export function bearerToken(header: string | undefined): string {
  const match = /^Bearer\s+(\S{10,200})$/i.exec(header ?? '');
  if (!match) throw new AppError('UNAUTHENTICATED', 'Send "Authorization: Bearer <token>".');
  return match[1]!;
}
