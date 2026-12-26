import { createClient } from 'redis';
import { AppError } from './errors.js';

export async function openRedis(url: string) {
  const client = createClient({ url });
  // Without a listener a dropped connection would crash the process.
  client.on('error', () => undefined);
  await client.connect();
  return client;
}
export type Redis = Awaited<ReturnType<typeof openRedis>>;

/** Fixed-window limit shared by every instance of a service. */
export async function rateLimit(
  redis: Redis,
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<void> {
  const window = Math.floor(Date.now() / 1000 / windowSeconds);
  const bucket = `rl:${key}:${window}`;
  const [count] = await redis.multi().incr(bucket).expire(bucket, windowSeconds).exec();
  if (Number(count) > limit)
    throw new AppError('RATE_LIMITED', `Too many requests. Wait ${windowSeconds} seconds.`);
}
