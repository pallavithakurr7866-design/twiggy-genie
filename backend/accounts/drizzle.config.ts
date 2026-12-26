import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/accounts/store/schema.ts',
  out: './migrations',
});
