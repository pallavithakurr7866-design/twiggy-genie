import { randomUUID } from 'node:crypto';
import { expect, type Page, test } from '@playwright/test';

/** Set SHOTS to a folder to keep screenshots of each stage. */
export async function shot(page: Page, name: string, fullPage = false) {
  if (!process.env.SHOTS) return;
  const path = `${process.env.SHOTS}/${test.info().project.name}-${name}.png`;
  await page.screenshot({ path, fullPage });
}

export async function noSidewaysScroll(page: Page) {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBeLessThanOrEqual(0);
}

export async function signUp(page: Page, name = 'Test Diner') {
  await page.goto('/');
  await page.getByLabel('Name', { exact: true }).fill(name);
  await page.getByLabel('Email').fill(`e2e-${randomUUID()}@example.test`);
  await page.getByLabel('Password').fill(randomUUID());
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByLabel('Message', { exact: true })).toBeVisible();
}

export async function openSidePanel(page: Page) {
  if (test.info().project.name !== 'mobile') return;
  await page
    .getByRole('navigation', { name: 'View' })
    .getByRole('button', { name: /cart/i })
    .click();
}
