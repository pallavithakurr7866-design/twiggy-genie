/** Every failure a caller can see has a stable code. The message says what to do next. */
export const ERROR_STATUS = {
  VALIDATION_FAILED: 400,
  UNKNOWN_ALLERGEN: 400,
  UNKNOWN_CITY: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  EMAIL_TAKEN: 409,
  CART_EMPTY: 409,
  CART_CHANGED: 409,
  DIFFERENT_RESTAURANT: 409,
  DIET_CONFLICT: 409,
  ALLERGEN_CONFLICT: 409,
  RESTAURANT_CLOSED: 409,
  OUT_OF_CITY: 409,
  BUDGET_EXCEEDED: 409,
  HIGH_VALUE_APPROVAL_REQUIRED: 409,
  CONFIRMATION_INVALID: 409,
  CONFIRMATION_EXPIRED: 409,
  CONFIRMATION_USED: 409,
  CONSENT_DECLINED: 409,
  WEB_APPROVAL_REQUIRED: 409,
  CANNOT_CANCEL: 409,
  RATE_LIMITED: 429,
  UPSTREAM_UNAVAILABLE: 503,
  INTERNAL: 500,
} as const;

export type ErrorCode = keyof typeof ERROR_STATUS;

export interface ErrorBody {
  code: ErrorCode;
  message: string;
  details?: Record<string, unknown>;
  request_id?: string;
}
