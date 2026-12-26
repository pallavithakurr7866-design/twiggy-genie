import { z } from 'zod';
import { addToCartRequestSchema, cartSchema } from './cart.js';
import {
  menuRequestSchema,
  menuResponseSchema,
  restaurantIdSchema,
  searchRequestSchema,
  searchResponseSchema,
} from './catalog.js';
import {
  orderIdSchema,
  orderSchema,
  placeOrderRequestSchema,
  previewResponseSchema,
} from './order.js';

const none = z.object({});
const byOrder = z.object({ order_id: orderIdSchema });

/** The MCP tool contract. External assistants and Genie use exactly these. */
export const TOOLS = {
  search_restaurants: {
    title: 'Search restaurants',
    description:
      "Find restaurants in the user's city with matching dishes. Results already respect the saved diet and allergens.",
    input: searchRequestSchema,
    output: searchResponseSchema,
    readOnly: true,
  },
  get_menu: {
    title: 'Get menu',
    description:
      "List one restaurant's dishes that suit the saved diet and allergens. Unsafe dishes are left out and counted.",
    input: menuRequestSchema.extend({ restaurant_id: restaurantIdSchema }),
    output: menuResponseSchema,
    readOnly: true,
  },
  add_to_cart: {
    title: 'Add to cart',
    description:
      'Add a dish, set its quantity or remove it. Refused if it conflicts with diet, allergens, opening state, city or budget. A cart holds one restaurant.',
    input: addToCartRequestSchema,
    output: cartSchema,
    readOnly: false,
  },
  view_cart: {
    title: 'View cart',
    description: 'Show the current cart, its total, delivery estimate and any problems.',
    input: none,
    output: cartSchema,
    readOnly: true,
  },
  preview_order: {
    title: 'Preview order',
    description:
      'Check the cart and return the full summary with a single-use confirmation_id. Show the summary to the user and wait for a clear yes. This does not place the order.',
    input: none,
    output: previewResponseSchema,
    readOnly: false,
  },
  place_order: {
    title: 'Place order',
    description:
      'Place the previewed order. Call only after the user has explicitly agreed to that preview. Any cart change makes the confirmation_id invalid.',
    input: placeOrderRequestSchema,
    output: orderSchema,
    readOnly: false,
  },
  track_order: {
    title: 'Track order',
    description: "Show the status, history and delivery estimate of one of the user's orders.",
    input: byOrder,
    output: orderSchema,
    readOnly: true,
  },
  cancel_order: {
    title: 'Cancel order',
    description:
      "Cancel one of the user's orders. Possible only before the restaurant starts preparing it.",
    input: byOrder,
    output: orderSchema,
    readOnly: false,
  },
} as const;

export type ToolName = keyof typeof TOOLS;
export const TOOL_NAMES = Object.keys(TOOLS) as ToolName[];
