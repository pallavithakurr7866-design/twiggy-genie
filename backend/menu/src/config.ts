import { baseEnv, loadConfig, secretEnv } from '@twiggy/service-kit';
import { z } from 'zod';

export const config = loadConfig(
  z.object({
    ...baseEnv,
    DATABASE_URL: z.url(),
    ASSERTION_PUBLIC_KEY: z.string().min(40),
    INTERNAL_SECRET: secretEnv,
    DATA_DIR: z.string().default('dataset'),
    /** Off: `is_open` alone decides. On: the printed hours (India time) are enforced too. */
    ENFORCE_OPENING_HOURS: z.stringbool().default(false),
  }),
);
