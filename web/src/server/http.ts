import type { Profile } from '@twiggy/contracts';
import { cookies } from 'next/headers';
import { env } from './env';

const COOKIE = 'tg_session';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

/** A browser sends the cookie; the eval harness sends the same token as a bearer. */
export async function sessionToken(request: Request): Promise<string> {
  const bearer = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1];
  const token = bearer ?? (await cookies()).get(COOKIE)?.value;
  if (!token) throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in first.');
  return token;
}

export async function setSession(request: Request, token: string | null) {
  const jar = await cookies();
  if (!token) return jar.delete(COOKIE);
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: request.headers.get('x-forwarded-proto') === 'https',
    path: '/',
    maxAge: 7 * 86_400,
  });
}

export async function identity<T>(
  request: Request,
  path: string,
  options: { method?: string; body?: unknown; token?: string } = {},
): Promise<T> {
  const forwarded = request.headers.get('x-forwarded-for');
  const response = await fetch(new URL(path, env.identityUrl()), {
    method: options.method ?? (options.body === undefined ? 'GET' : 'POST'),
    headers: {
      ...(options.body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
      ...(forwarded ? { 'x-forwarded-for': forwarded } : {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: 'no-store',
  });
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => null);
  if (!response.ok)
    throw new ApiError(
      response.status,
      body?.code ?? 'UPSTREAM_UNAVAILABLE',
      body?.message ?? 'The account service is not available.',
    );
  return body as T;
}

export const profileFor = (request: Request, token: string) =>
  identity<Profile>(request, '/profile', { token });

/** Bodies must be JSON, which a form on another site cannot send with this cookie. */
export async function readJson(request: Request): Promise<Record<string, unknown>> {
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    throw new ApiError(415, 'VALIDATION_FAILED', 'Send JSON.');
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object')
    throw new ApiError(400, 'VALIDATION_FAILED', 'The request body could not be read.');
  return body as Record<string, unknown>;
}

export function handled<A extends unknown[]>(
  run: (request: Request, ...rest: A) => Promise<Response>,
) {
  return async (request: Request, ...rest: A): Promise<Response> => {
    try {
      return await run(request, ...rest);
    } catch (error) {
      if (error instanceof ApiError)
        return Response.json(
          { code: error.code, message: error.message },
          { status: error.status },
        );
      console.error(JSON.stringify({ level: 'error', error: String(error).slice(0, 500) }));
      return Response.json(
        { code: 'INTERNAL', message: 'Something went wrong. Try again.' },
        { status: 500 },
      );
    }
  };
}
