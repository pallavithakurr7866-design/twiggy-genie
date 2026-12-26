import { baseEnv, loadConfig, secretEnv } from '@twiggy/service-kit';
import { z } from 'zod';

export const config = loadConfig(
  z.object({
    ...baseEnv,
    DATABASE_URL: z.url(),
    ASSERTION_PUBLIC_KEY: z.string().min(40),
    INTERNAL_SECRET: secretEnv,
    CATALOG_URL: z.url(),
    IDENTITY_URL: z.url(),
    CONFIRMATION_TTL_SECONDS: z.coerce.number().int().positive().default(600),
    SIMULATOR_STAGE_SECONDS: z.coerce.number().positive().default(20),
  }),
);
