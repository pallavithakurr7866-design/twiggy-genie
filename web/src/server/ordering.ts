/**
 * Approvals and group orders are things only a person does, so they are not MCP tools. The web
 * server calls ordering for them with the signed identity of whoever is signed in. Ordering
 * refuses these calls for a connected assistant's token.
 */
import { createHmac } from 'node:crypto';
import { ApiError } from './http';

const ordering = () => process.env['ORDERING_URL'] || 'http://localhost:3000';

function serviceToken(): string {
  const time = String(Math.floor(Date.now() / 1000));
  const mac = createHmac('sha256', process.env['INTERNAL_SECRET'] ?? '').update(time);
  return `${time}.${mac.digest('base64url')}`;
}

async function answer<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => null);
  if (!response.ok)
    throw new ApiError(
      response.status,
      body?.code ?? 'UPSTREAM_UNAVAILABLE',
      body?.message ?? 'The service is not available.',
    );
  return body as T;
}

export async function orderingFor(token: string) {
  const identity = process.env['IDENTITY_URL'] || 'http://localhost:8080';
  const { assertion } = await answer<{ assertion: string }>(
    await fetch(new URL('/internal/introspect', identity), {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-service-token': serviceToken() },
      body: JSON.stringify({ token }),
      cache: 'no-store',
    }),
  );
  return <T>(path: string, body?: unknown, method = body === undefined ? 'GET' : 'POST') =>
    fetch(new URL(path, ordering()), {
      method,
      headers: {
        'x-user-assertion': assertion,
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
    }).then((response) => answer<T>(response));
}
