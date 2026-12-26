import type { Outcome } from '@/agent/types';
import { handled, readJson, sessionToken } from '@/server/http';
import { mcpCommerce } from '@/server/mcp';

async function run(token: string, name: 'view_cart' | 'add_to_cart', args = {}) {
  const commerce = mcpCommerce(token);
  try {
    const outcome: Outcome = await commerce.call(name, args);
    return outcome.ok
      ? Response.json(outcome.data)
      : Response.json({ code: outcome.code, message: outcome.message }, { status: 409 });
  } finally {
    await commerce.close();
  }
}

export const GET = handled(async (request) => run(await sessionToken(request), 'view_cart'));

export const POST = handled(async (request) => {
  const token = await sessionToken(request);
  const { dish_id, quantity, allow_over_budget } = await readJson(request);
  return run(token, 'add_to_cart', {
    dish_id,
    quantity,
    mode: 'set',
    allow_over_budget: allow_over_budget === true,
  });
});
