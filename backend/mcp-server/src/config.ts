import { baseEnv, loadConfig, secretEnv } from '@twiggy/service-kit';
import { z } from 'zod';

export const config = loadConfig(
  z.object({
    ...baseEnv,
    REDIS_URL: z.url(),
    INTERNAL_SECRET: secretEnv,
    IDENTITY_URL: z.url(),
    CATALOG_URL: z.url(),
    ORDERING_URL: z.url(),
    CALLS_PER_MINUTE: z.coerce.number().int().positive().default(240),
  }),
);
