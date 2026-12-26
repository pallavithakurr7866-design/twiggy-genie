import { handled, identity, sessionToken } from '@/server/http';

/** A token for the user's own assistant. It is shown once; making another ends it. */
export const POST = handled(async (request) => {
  const token = await sessionToken(request);
  return Response.json(await identity(request, '/tokens/assistant', { method: 'POST', token }));
});

export const DELETE = handled(async (request) => {
  const token = await sessionToken(request);
  await identity(request, '/tokens/assistant', { method: 'DELETE', token });
  return new Response(null, { status: 204 });
});
