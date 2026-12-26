import type { ErrorBody } from '@twiggy/contracts';
import { AppError } from './errors.js';
import { currentRequestId } from './request-context.js';

interface CallOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  query?: Record<string, unknown>;
  timeoutMs?: number;
}

/** A JSON call to another service. Their errors come back as the same AppError. */
export async function callService<T>(
  base: string,
  path: string,
  options: CallOptions = {},
): Promise<T> {
  const url = new URL(path, base);
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
  }
  const requestId = currentRequestId();
  let response: globalThis.Response;
  try {
    response = await fetch(url, {
      method: options.method ?? (options.body === undefined ? 'GET' : 'POST'),
      headers: {
        ...(options.body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(requestId ? { 'x-request-id': requestId } : {}),
        ...options.headers,
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: AbortSignal.timeout(options.timeoutMs ?? 5000),
    });
  } catch {
    throw new AppError('UPSTREAM_UNAVAILABLE', 'A service did not answer. Try again shortly.');
  }
  const body = (await response.json().catch(() => undefined)) as unknown;
  if (response.ok) return body as T;
  const error = body as ErrorBody | undefined;
  if (error?.code) throw new AppError(error.code, error.message, error.details);
  throw new AppError('UPSTREAM_UNAVAILABLE', 'A service failed. Try again shortly.');
}
