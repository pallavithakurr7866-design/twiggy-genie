import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { expect, test } from '@playwright/test';
import { noSidewaysScroll, openSidePanel, shot, signUp } from './support';

test('an outside assistant cannot order without the person approving', async ({
  page,
  baseURL,
}) => {
  await signUp(page);
  const { token } = await (await page.request.post('/api/assistant', { data: {} })).json();

  const client = new Client({ name: 'e2e-assistant', version: '1.0.0' });
  await client.connect(
    new StreamableHTTPClientTransport(new URL('/mcp', baseURL), {
      requestInit: { headers: { authorization: `Bearer ${token}` } },
    }),
  );
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const result = await client.callTool({ name, arguments: args });
    const text = (result.content as { text: string }[])[0]?.text ?? '{}';
    return { failed: !!result.isError, body: JSON.parse(text) };
  };
  expect((await call('add_to_cart', { dish_id: 'D0001' })).failed).toBe(false);
  const preview = await call('preview_order');
  const placed = await call('place_order', { confirmation_id: preview.body.confirmation_id });
  expect(placed.body.code).toBe('WEB_APPROVAL_REQUIRED');

  // The assistant's own token must not be able to do what only the person may.
  const bearer = { headers: { authorization: `Bearer ${token}` } };
  const list = await page.request.get('/api/approvals', bearer);
  expect(list.status()).toBe(403);
  const widen = await page.request.put('/api/me', {
    ...bearer,
    data: { diet: 'nonveg', allergens: [], city: 'Bengaluru' },
  });
  expect(widen.status()).toBe(403);
  expect((await page.request.post('/api/assistant', { ...bearer, data: {} })).status()).toBe(403);

  await openSidePanel(page);
  const approvals = page.getByRole('region', { name: 'Approvals' });
  await expect(approvals).toBeVisible();
  await shot(page, '6-approval');
  await approvals.getByRole('button', { name: 'Approve order' }).click();
  await expect(page.getByRole('region', { name: 'Orders' }).getByLabel('Progress')).toBeVisible();
  await expect(approvals).toBeHidden();

  const again = await call('place_order', { confirmation_id: preview.body.confirmation_id });
  expect(again.body.code).toBe('CONFIRMATION_USED');
  await client.close();
});

test('two people build a group order and the host pays', async ({ page, browser }) => {
  await signUp(page, 'Host');
  await openSidePanel(page);
  await page.getByRole('button', { name: 'Start a group order' }).click();
  await page.waitForURL(/\/group\//);

  const context = await browser.newContext();
  const friend = await context.newPage();
  await signUp(friend, 'Friend');
  await friend.goto(page.url());

  await friend
    .getByRole('button', { name: /^One more / })
    .first()
    .click();
  await expect(friend.getByRole('region', { name: 'Group cart' })).toContainText('for you');
  await page
    .getByRole('button', { name: /^One more / })
    .first()
    .click();

  const cart = page.getByRole('region', { name: 'Group cart' });
  await expect(cart).toContainText('for Friend');
  await expect(cart).toContainText('for you');
  await noSidewaysScroll(page);
  await shot(page, '7-group');
  await page.getByRole('button', { name: 'Review order' }).click();
  await page.getByRole('button', { name: 'Place group order' }).click();
  await expect(cart).toContainText('This order has been placed.');
  // The host can follow it from the home page.
  await page.goto('/');
  await openSidePanel(page);
  await expect(page.getByRole('region', { name: 'Orders' }).getByLabel('Progress')).toBeVisible();
  await context.close();
});
