import { z } from 'zod';
import { allergenSchema, citySchema, dietSchema, vegTypeSchema } from './vocabulary.js';

export const restaurantIdSchema = z.string().regex(/^R\d{3}$/, 'Restaurant ids look like R001');
export const dishIdSchema = z.string().regex(/^D\d{4}$/, 'Dish ids look like D0001');

const dishFilters = {
  query: z.string().max(100).optional().describe('Words from a dish, restaurant or cuisine name'),
  veg_only: z.boolean().optional().describe('Only vegetarian dishes'),
  min_spice: z.int().min(0).max(5).optional().describe('3 or more means spicy'),
  max_price: z.int().positive().optional().describe('Highest price of one dish, in rupees'),
  max_eta_minutes: z.int().positive().optional().describe('Delivery time limit'),
  exclude_allergens: z
    .array(z.string().max(40))
    .max(10)
    .optional()
    .describe('Extra allergens to avoid, on top of the saved ones'),
};

export const searchRequestSchema = z.object({
  ...dishFilters,
  cuisine: z.string().max(40).optional(),
  min_rating: z.number().min(0).max(5).optional().describe('Restaurant rating'),
  sort: z.enum(['rating', 'price', 'eta']).optional(),
});
export type SearchRequest = z.infer<typeof searchRequestSchema>;

export const menuRequestSchema = z.object(dishFilters);
export type MenuRequest = z.infer<typeof menuRequestSchema>;

export const dishSchema = z.object({
  dish_id: dishIdSchema,
  name: z.string(),
  price: z.int(),
  veg_type: vegTypeSchema,
  jain_friendly: z.boolean(),
  spice_level: z.int(),
  allergens: z.array(allergenSchema),
  rating: z.number(),
  eta_minutes: z.int(),
});
export type DishView = z.infer<typeof dishSchema>;

const restaurantFields = {
  restaurant_id: restaurantIdSchema,
  name: z.string(),
  city: citySchema,
  cuisine: z.string(),
  rating: z.number(),
  open: z.boolean(),
  open_hours: z.string(),
};

export const searchResponseSchema = z.object({
  restaurants: z.array(z.object({ ...restaurantFields, dishes: z.array(dishSchema) })),
  total_matches: z.int(),
  notice: z.string().optional(),
});

export const menuResponseSchema = z.object({
  restaurant: z.object({ ...restaurantFields, delivers_to_you: z.boolean() }),
  dishes: z.array(dishSchema),
  hidden_for_safety: z.int().describe('Dishes left out because of diet or allergens'),
});

export const blockReasonSchema = z.object({
  code: z.enum(['DIET_CONFLICT', 'ALLERGEN_CONFLICT', 'RESTAURANT_CLOSED', 'OUT_OF_CITY']),
  message: z.string(),
});
export type BlockReason = z.infer<typeof blockReasonSchema>;

export const quantitySchema = z.int().min(1).max(50);

export const quoteRequestSchema = z.object({
  items: z
    .array(
      z.object({
        dish_id: dishIdSchema,
        quantity: quantitySchema,
        /** Check this line against someone else's diet and allergies (a group order). */
        eater: z.object({ diet: dietSchema, allergens: z.array(allergenSchema) }).optional(),
      }),
    )
    .min(1)
    .max(30),
});

export const lineSchema = z.object({
  dish_id: dishIdSchema,
  name: z.string(),
  quantity: quantitySchema,
  unit_price: z.int(),
  line_total: z.int(),
  veg_type: vegTypeSchema,
  allergens: z.array(allergenSchema),
  blocked_by: z.array(blockReasonSchema),
});
export type Line = z.infer<typeof lineSchema>;

/** The catalog prices a cart and says everything that stops it being ordered. */
export const quoteResponseSchema = z.object({
  restaurant: z.object({ id: restaurantIdSchema, name: z.string() }),
  items: z.array(lineSchema),
  total: z.int(),
  eta_minutes: z.int(),
});
export type Quote = z.infer<typeof quoteResponseSchema>;
export type QuoteRequest = z.infer<typeof quoteRequestSchema>;
