import { ORDER_STATUSES, type OrderStatus } from '@twiggy/contracts';

const PATH = ORDER_STATUSES.filter((status) => status !== 'CANCELLED');
export const CANCELLABLE = ['PLACED', 'ACCEPTED'] as const satisfies readonly OrderStatus[];

/** The next stage, or null once delivered or cancelled. */
export function nextStatus(status: OrderStatus): OrderStatus | null {
  const index = PATH.indexOf(status as (typeof PATH)[number]);
  return index === -1 ? null : (PATH[index + 1] ?? null);
}

export const canCancel = (status: OrderStatus): boolean =>
  (CANCELLABLE as readonly OrderStatus[]).includes(status);
