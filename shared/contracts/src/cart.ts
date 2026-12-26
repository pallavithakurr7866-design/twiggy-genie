import { z } from 'zod';
import { dishIdSchema, lineSchema, restaurantIdSchema } from './catalog.js';

export const MAX_QUANTITY = 50;
export const HIGH_VALUE_THRESHOLD = 2_000;

export const addToCartRequestSchema = z.object({
  dish_id: dishIdSchema,
  quantity: z
    .int()
    .min(0)
    .max(MAX_QUANTITY)
    .default(1)
    .describe('Portions. With mode "set", 0 removes the dish'),
  mode: z
    .enum(['add', 'set'])
    .default('add')
    .describe('"add" increases the quantity; "set" makes it exactly this'),
  max_total: z
    .int()
    .positive()
    .optional()
    .describe('A spending limit the user gave for this order, in rupees'),
  allow_over_budget: z
    .boolean()
    .default(false)
    .describe('Only after BUDGET_EXCEEDED, and only if the user agreed to pay that amount'),
  replace_cart: z
    .boolean()
    .default(false)
    .describe('Empty the cart first. Needed to switch restaurant; ask the user before using it'),
});
export type AddToCartRequest = z.infer<typeof addToCartRequestSchema>;

export const cartSchema = z.object({
  version: z.int(),
  restaurant: z.object({ id: restaurantIdSchema, name: z.string() }).nullable(),
  items: z.array(lineSchema),
  total: z.int(),
  budget_limit: z.int().nullable(),
  eta_minutes: z.int().nullable(),
  delivery_address: z.string(),
  problems: z.array(z.string()).describe('Reasons this cart cannot be ordered yet'),
});
export type Cart = z.infer<typeof cartSchema>;
