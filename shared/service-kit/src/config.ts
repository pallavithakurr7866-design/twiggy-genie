import { z } from 'zod';

/** Reads the environment once and fails at start-up with every problem named. */
export function loadConfig<T extends z.ZodType>(schema: T): z.infer<T> {
  const result = schema.safeParse(process.env);
  if (result.success) return result.data;
  const problems = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
  throw new Error(`Invalid configuration:\n  ${problems.join('\n  ')}`);
}

export const baseEnv = {
  PORT: z.coerce.number().int().default(3000),
};
export const secretEnv = z.string().min(32);
