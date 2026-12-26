import { baseEnv, loadConfig, secretEnv } from '@twiggy/service-kit';
import { z } from 'zod';

export const config = loadConfig(
  z.object({
    ...baseEnv,
    DATABASE_URL: z.url(),
    REDIS_URL: z.url(),
    INTERNAL_SECRET: secretEnv,
    ASSERTION_PRIVATE_KEY: z.string().min(40),
    TOKEN_TTL_DAYS: z.coerce.number().positive().default(7),
    EVAL_TOKENS_PER_MINUTE: z.coerce.number().int().positive().default(120),
  }),
);
