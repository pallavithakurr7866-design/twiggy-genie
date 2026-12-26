import { ApiError, handled, identity, readJson, sessionToken, setSession } from '@/server/http';

export const POST = handled(async (request, context: { params: Promise<{ action: string }> }) => {
  const { action } = await context.params;
  if (action === 'logout') {
    const token = await sessionToken(request);
    await identity(request, '/auth/logout', { method: 'POST', token }).catch(() => undefined);
    await setSession(request, null);
    return new Response(null, { status: 204 });
  }
  if (action !== 'login' && action !== 'signup')
    throw new ApiError(404, 'NOT_FOUND', 'No such route.');
  const { token, profile } = await identity<{ token: string; profile: unknown }>(
    request,
    `/auth/${action}`,
    { body: await readJson(request) },
  );
  await setSession(request, token);
  return Response.json({ profile });
});
