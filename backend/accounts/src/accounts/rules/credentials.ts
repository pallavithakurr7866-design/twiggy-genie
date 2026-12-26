import { argon2, createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const PARAMS = { parallelism: 1, tagLength: 32, memory: 19_456, passes: 2 };

const derive = (password: string, nonce: Buffer): Promise<Buffer> =>
  new Promise((resolve, reject) =>
    argon2('argon2id', { ...PARAMS, message: password, nonce }, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );

export async function hashPassword(password: string): Promise<string> {
  const nonce = randomBytes(16);
  const key = await derive(password, nonce);
  return `argon2id$${nonce.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [, nonce, key] = stored.split('$');
  if (!nonce || !key) return false;
  const wanted = Buffer.from(key, 'base64');
  const given = await derive(password, Buffer.from(nonce, 'base64'));
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

export const hashToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');
export const newToken = (): string => `tg_${randomBytes(32).toString('base64url')}`;
