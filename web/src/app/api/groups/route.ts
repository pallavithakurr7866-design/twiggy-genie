import { ApiError, handled, readJson, sessionToken } from '@/server/http';
import { mcpCommerce } from '@/server/mcp';
import { orderingFor } from '@/server/ordering';

const CODE = /^[\w-]{16}$/;

function codeOf(value: unknown): string {
  if (typeof value !== 'string' || !CODE.test(value))
    throw new ApiError(400, 'VALIDATION_FAILED', 'That invitation link is not valid.');
  return value;
}

/** The group, plus the menu of its restaurant as this person may eat from it. */
export const GET = handled(async (request) => {
  const token = await sessionToken(request);
  const url = new URL(request.url);
  const code = codeOf(url.searchParams.get('code'));
  const ordering = await orderingFor(token);
  const group = await ordering<{ restaurant: { id: string } | null }>(`/groups/${code}`);
  const restaurant = group.restaurant?.id ?? url.searchParams.get('restaurant');
  const commerce = mcpCommerce(token);
  try {
    const found = restaurant
      ? await commerce.call('get_menu', { restaurant_id: restaurant })
      : await commerce.call('search_restaurants', {
          query: url.searchParams.get('q') || undefined,
        });
    return Response.json({ group, [restaurant ? 'menu' : 'search']: found.ok ? found.data : null });
  } finally {
    await commerce.close();
  }
});

export const POST = handled(async (request) => {
  const token = await sessionToken(request);
  const body = await readJson(request);
  const ordering = await orderingFor(token);
  if (body['action'] === 'create')
    return Response.json(await ordering('/groups', undefined, 'POST'));
  const code = codeOf(body['code']);
  if (body['action'] === 'set')
    return Response.json(
      await ordering(`/groups/${code}/items`, {
        dish_id: body['dish_id'],
        quantity: body['quantity'],
      }),
    );
  if (body['action'] === 'preview')
    return Response.json(await ordering(`/groups/${code}/preview`, undefined, 'POST'));
  if (body['action'] === 'place')
    return Response.json(
      await ordering(`/groups/${code}/place`, {
        confirmation_id: body['confirmation_id'],
        approve_high_value: body['approve_high_value'] === true,
      }),
    );
  throw new ApiError(400, 'VALIDATION_FAILED', 'Unknown action.');
});
