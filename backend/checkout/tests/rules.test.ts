import { describe, expect, it } from 'vitest';
import { applyChange, signature, spendingLimit } from '../src/cart/rules/rules.js';
import { canCancel, nextStatus } from '../src/orders/rules/lifecycle.js';

const cart = [{ dish_id: 'D0001', quantity: 1 }];

describe('cart changes', () => {
  it('adds to or sets a quantity, and removes at zero', () => {
    expect(applyChange(cart, { dish_id: 'D0001', quantity: 2, mode: 'add' })[0]?.quantity).toBe(3);
    expect(applyChange(cart, { dish_id: 'D0001', quantity: 2, mode: 'set' })[0]?.quantity).toBe(2);
    expect(applyChange(cart, { dish_id: 'D0001', quantity: 0, mode: 'set' })).toEqual([]);
  });
  it('refuses more than 50 portions', () => {
    expect(() => applyChange(cart, { dish_id: 'D0001', quantity: 50, mode: 'add' })).toThrow(/50/);
  });
  it('names the same cart the same way whatever the order', () => {
    const two = [...cart, { dish_id: 'D0002', quantity: 2 }];
    expect(signature(two)).toBe(signature([...two].reverse()));
  });
  it('takes the tighter spending limit', () => {
    expect(spendingLimit(500, 300)).toBe(300);
    expect(spendingLimit(null, 300)).toBe(300);
    expect(spendingLimit(null, null)).toBeNull();
  });
});

describe('order lifecycle', () => {
  it('walks to delivered and stops', () => {
    expect(nextStatus('PLACED')).toBe('ACCEPTED');
    expect(nextStatus('OUT_FOR_DELIVERY')).toBe('DELIVERED');
    expect(nextStatus('DELIVERED')).toBeNull();
    expect(nextStatus('CANCELLED')).toBeNull();
  });
  it('allows cancelling only before preparation', () => {
    expect([canCancel('PLACED'), canCancel('ACCEPTED'), canCancel('PREPARING')]).toEqual([
      true,
      true,
      false,
    ]);
  });
});
