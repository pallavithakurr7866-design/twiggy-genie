import { z } from 'zod';
import { lineSchema, restaurantIdSchema } from './catalog.js';

export const ORDER_STATUSES = [
  'PLACED',
  'ACCEPTED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
] as const;
export const orderStatusSchema = z.enum(ORDER_STATUSES);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

const restaurant = z.object({ id: restaurantIdSchema, name: z.string() });
const orderedItemSchema = lineSchema.omit({ blocked_by: true });

export const previewResponseSchema = z.object({
  confirmation_id: z.string().describe('Single use. Pass to place_order after the user agrees'),
  expires_at: z.string(),
  restaurant,
  items: z.array(orderedItemSchema),
  total: z.int(),
  eta_minutes: z.int(),
  delivery_address: z.string(),
  payment_method: z.literal('CASH_ON_DELIVERY'),
  requires_high_value_approval: z
    .boolean()
    .describe('True above 2000 rupees: the user must approve the amount a second time'),
});
export type Preview = z.infer<typeof previewResponseSchema>;

/** An order an outside assistant tried to place, waiting for the user. */
export interface PendingApproval {
  restaurant: string;
  items: { name: string; quantity: number; line_total: number }[];
  total: number;
  delivery_address: string;
}

export const placeOrderRequestSchema = z.object({
  confirmation_id: z.string().min(1).max(100).describe('From preview_order'),
  approve_high_value: z
    .boolean()
    .default(false)
    .describe('Only after HIGH_VALUE_APPROVAL_REQUIRED, once the user approved the amount'),
});
export type PlaceOrderRequest = z.infer<typeof placeOrderRequestSchema>;

export const orderIdSchema = z.uuid().describe('Order id from place_order');

export const orderSchema = z.object({
  order_id: z.uuid(),
  status: orderStatusSchema,
  restaurant,
  items: z.array(orderedItemSchema),
  total: z.int(),
  delivery_address: z.string(),
  payment_method: z.literal('CASH_ON_DELIVERY'),
  eta_minutes: z.int(),
  estimated_delivery_at: z.string(),
  placed_at: z.string(),
  can_cancel: z.boolean(),
  history: z.array(z.object({ status: orderStatusSchema, at: z.string() })),
});
export type Order = z.infer<typeof orderSchema>;
export const orderListSchema = z.object({ orders: z.array(orderSchema) });
