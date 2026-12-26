import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/menu/store/schema.ts',
  out: './migrations',
});
