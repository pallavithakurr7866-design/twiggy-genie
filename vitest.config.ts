import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['{shared,backend,quality}/*/tests/**/*.test.ts', 'web/tests/**/*.test.ts'],
        },
      },
      {
        test: {
          name: 'integration',
          include: ['quality/tests/integration/**/*.test.ts'],
          testTimeout: 60_000,
          hookTimeout: 60_000,
          fileParallelism: false,
        },
      },
    ],
  },
});
