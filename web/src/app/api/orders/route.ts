import type { Order } from '@twiggy/contracts';
import { ApiError, handled, readJson, sessionToken } from '@/server/http';
import { mcpCommerce } from '@/server/mcp';
import { orderingFor } from '@/server/ordering';

/**
 * Asked of ordering, not of the chat's memory, so that orders approved for a connected
 * assistant and group orders are listed too.
 */
export const GET = handled(async (request) => {
  const ordering = await orderingFor(await sessionToken(request));
  const { orders } = await ordering<{ orders: Order[] }>('/orders');
  return Response.json({ orders: orders.slice(0, 5) });
});

export const POST = handled(async (request) => {
  const token = await sessionToken(request);
  const { order_id } = await readJson(request);
  const commerce = mcpCommerce(token);
  try {
    const outcome = await commerce.call('cancel_order', { order_id });
    if (!outcome.ok) throw new ApiError(409, outcome.code, outcome.message);
    return Response.json(outcome.data);
  } finally {
    await commerce.close();
  }
});
