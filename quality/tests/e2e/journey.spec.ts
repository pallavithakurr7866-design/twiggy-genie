import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { noSidewaysScroll, shot } from './support';

test('sign up, order through Genie and see the order tracked', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Create account' })).toBeVisible();
  await noSidewaysScroll(page);
  await shot(page, '1-signup');
  await shot(page, '1-landing-full', true);

  await page.getByLabel('Name', { exact: true }).fill('Test Diner');
  await page.getByLabel('Email').fill(`e2e-${randomUUID()}@example.test`);
  await page.getByLabel('Password').fill(randomUUID());
  await page.getByRole('button', { name: 'Create account' }).click();

  const message = page.getByLabel('Message', { exact: true });
  await expect(message).toBeVisible();
  await noSidewaysScroll(page);
  await shot(page, '2-empty-chat');

  const reply = async (text: string) => {
    await message.fill(text);
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText(/^(Thinking…|Running .+…)$/)).toHaveCount(0);
  };

  await reply('Add one paneer dish under 300 rupees to my cart, any restaurant. You choose.');
  // The model may stop after adding, so ask for the summary when no question is open yet.
  const confirm = page.getByRole('button', { name: /^(Place order|Approve)/ });
  if ((await confirm.count()) === 0) await reply('Show me the order summary.');
  await expect(confirm).toBeVisible();
  await noSidewaysScroll(page);
  await shot(page, '3-confirm');

  await confirm.click();
  await expect(page.getByText(/^(Thinking…|Running .+…)$/)).toHaveCount(0);
  await expect(page.getByRole('log').getByText(/Order placed/)).toBeVisible();
  await shot(page, '4-placed');

  if (test.info().project.name === 'mobile') {
    await page
      .getByRole('navigation', { name: 'View' })
      .getByRole('button', { name: /cart/i })
      .click();
  }
  await expect(page.getByRole('region', { name: 'Orders' }).getByLabel('Progress')).toBeVisible();
  await noSidewaysScroll(page);
  await shot(page, '5-tracking');

  // The server pushes the next stage and Genie says so in the chat, without a reload.
  if (test.info().project.name === 'mobile') {
    await page
      .getByRole('navigation', { name: 'View' })
      .getByRole('button', { name: /chat/i })
      .click();
  }
  await expect(page.getByRole('log').getByText(/has been accepted/)).toBeVisible({
    timeout: 45_000,
  });
  expect(errors).toEqual([]);
});
