import type { Quote, QuoteRequest, UserContext } from '@twiggy/contracts';
import {
  callService,
  publicKeyFrom,
  SERVICE_HEADER,
  serviceToken,
  USER_HEADER,
  verifyAssertion,
} from '@twiggy/service-kit';
import type { Request } from 'express';
import { config } from '../../config.js';

const identityKey = publicKeyFrom(config.ASSERTION_PUBLIC_KEY);

/** The signed user on a request, with the assertion kept to pass on to the catalog. */
export interface Caller {
  user: UserContext;
  assertion: string;
}

export function caller(req: Request): Caller {
  const assertion = req.header(USER_HEADER) ?? '';
  return { user: verifyAssertion(assertion, identityKey), assertion };
}

export const DB = Symbol('database');

export const quote = (who: Caller, items: QuoteRequest['items']) =>
  callService<Quote>(config.CATALOG_URL, '/quote', {
    body: { items },
    headers: { [USER_HEADER]: who.assertion },
  });

export interface Eating {
  id: string;
  name: string;
  diet: UserContext['diet'];
  allergens: UserContext['allergens'];
}

export const eaters = (ids: string[]) =>
  callService<{ eaters: Eating[] }>(config.IDENTITY_URL, '/internal/eaters', {
    body: { ids },
    headers: { [SERVICE_HEADER]: serviceToken(config.INTERNAL_SECRET) },
  });
