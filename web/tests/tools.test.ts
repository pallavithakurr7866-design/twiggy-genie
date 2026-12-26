import { TOOLS } from '@twiggy/contracts';
import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import { lenient, withoutNulls } from '../src/agent/tools';

describe('tool input from models that send null for unused fields', () => {
  const schema = lenient(TOOLS.search_restaurants.input as z.ZodObject);

  it('accepts the call a provider rejected during evaluation', () => {
    const parsed = schema.parse({ cuisine: null, max_price: null, veg_only: true });
    expect(withoutNulls(parsed)).toMatchObject({ veg_only: true });
    expect(withoutNulls(parsed)).not.toHaveProperty('cuisine');
  });

  it('still requires required fields', () => {
    const add = lenient(TOOLS.add_to_cart.input as z.ZodObject);
    expect(add.safeParse({ dish_id: null }).success).toBe(false);
  });
});
