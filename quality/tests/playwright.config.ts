import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 240_000,
  expect: { timeout: 90_000 },
  workers: 1,
  outputDir: './e2e/.results',
  use: {
    baseURL: process.env.TWIGGY_URL ?? 'http://localhost:8080',
    // Uses the installed Chrome, so no browser download is needed.
    channel: process.env.PLAYWRIGHT_CHANNEL ?? 'chrome',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { viewport: { width: 360, height: 740 }, hasTouch: true } },
  ],
});
