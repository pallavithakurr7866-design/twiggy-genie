import { ApiError, handled, readJson, sessionToken } from '@/server/http';
import { orderingFor } from '@/server/ordering';

export const GET = handled(async (request) => {
  const ordering = await orderingFor(await sessionToken(request));
  return Response.json(await ordering('/orders/approvals'));
});

export const POST = handled(async (request) => {
  const token = await sessionToken(request);
  const { id, decision } = await readJson(request);
  if (typeof id !== 'string' || !/^[0-9a-f]{64}$/.test(id))
    throw new ApiError(400, 'VALIDATION_FAILED', 'Unknown approval.');
  if (decision !== 'approve' && decision !== 'reject')
    throw new ApiError(400, 'VALIDATION_FAILED', 'Approve or reject.');
  const ordering = await orderingFor(token);
  const result = await ordering(`/orders/approvals/${id}/${decision}`, undefined, 'POST');
  return Response.json(result ?? { rejected: true });
});
