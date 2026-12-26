import { type AddToCartRequest, MAX_QUANTITY } from '@twiggy/contracts';
import { AppError } from '@twiggy/service-kit';

export interface Item {
  dish_id: string;
  quantity: number;
}

export function applyChange(
  items: readonly Item[],
  change: Pick<AddToCartRequest, 'dish_id' | 'quantity' | 'mode'>,
): Item[] {
  const current = items.find((item) => item.dish_id === change.dish_id)?.quantity ?? 0;
  if (change.mode === 'add' && change.quantity === 0)
    throw new AppError('VALIDATION_FAILED', 'To remove a dish use mode "set" with quantity 0.');
  const quantity = change.mode === 'add' ? current + change.quantity : change.quantity;
  if (quantity > MAX_QUANTITY)
    throw new AppError('VALIDATION_FAILED', `At most ${MAX_QUANTITY} portions of one dish.`);
  if (quantity === 0) {
    if (current === 0) throw new AppError('NOT_FOUND', 'That dish is not in the cart.');
    return items.filter((item) => item.dish_id !== change.dish_id);
  }
  return current === 0
    ? [...items, { dish_id: change.dish_id, quantity }]
    : items.map((item) => (item.dish_id === change.dish_id ? { ...item, quantity } : item));
}

/** Names one exact cart, so an approval cannot be carried over to a different one. */
export const signature = (items: readonly Item[]): string =>
  items
    .map((item) => `${item.dish_id}x${item.quantity}`)
    .sort()
    .join(',');

/** The tighter of the saved budget and the limit given for this order. */
export function spendingLimit(
  profileBudget: number | null,
  orderLimit: number | null,
): number | null {
  const limits = [profileBudget, orderLimit].filter((limit): limit is number => limit !== null);
  return limits.length > 0 ? Math.min(...limits) : null;
}

export const overBudgetMessage = (total: number, limit: number): string =>
  `This comes to ₹${total}, over the ₹${limit} limit. Tell the user. Only if they agree to pay ₹${total}, call add_to_cart again with allow_over_budget set to true.`;
