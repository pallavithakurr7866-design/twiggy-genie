import { ApiError, handled, identity, readJson, sessionToken } from '@/server/http';

export const POST = handled(async (request) => {
  const token = await sessionToken(request);
  const { action, id, ...address } = await readJson(request);
  if (action === 'add')
    return Response.json(await identity(request, '/addresses', { token, body: address }));
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id))
    throw new ApiError(400, 'VALIDATION_FAILED', 'Which address?');
  const path = action === 'default' ? `/addresses/${id}/default` : `/addresses/${id}`;
  const method = action === 'default' ? 'POST' : 'DELETE';
  return Response.json(await identity(request, path, { token, method }));
});
