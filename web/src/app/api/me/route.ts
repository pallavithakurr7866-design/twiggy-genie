import { handled, identity, profileFor, readJson, sessionToken } from '@/server/http';

export const GET = handled(async (request) => {
  const token = await sessionToken(request);
  const [profile, { addresses }] = await Promise.all([
    profileFor(request, token),
    identity<{ addresses: unknown[] }>(request, '/addresses', { token }),
  ]);
  return Response.json({ profile, addresses });
});

export const PUT = handled(async (request) => {
  const token = await sessionToken(request);
  const profile = await identity(request, '/profile', {
    method: 'PUT',
    token,
    body: await readJson(request),
  });
  return Response.json({ profile });
});
