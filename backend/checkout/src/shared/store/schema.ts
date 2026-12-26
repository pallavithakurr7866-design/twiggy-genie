import {
  boolean,
  index,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  serial,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export const ordering = pgSchema('ordering');

const time = (name: string) => timestamp(name, { withTimezone: true });

export const carts = ordering.table('carts', {
  userId: uuid('user_id').primaryKey(),
  /** Moves on every change, which voids any confirmation made from an older cart. */
  version: integer().notNull().default(0),
  maxTotal: integer('max_total'),
  updatedAt: time('updated_at').notNull().defaultNow(),
});

export const cartItems = ordering.table(
  'cart_items',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => carts.userId, { onDelete: 'cascade' }),
    dishId: text('dish_id').notNull(),
    quantity: integer().notNull(),
    addedAt: time('added_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.dishId] })],
);

/** A budget refusal, and whether the user has since accepted that exact cart and total. */
export const approvals = ordering.table(
  'approvals',
  {
    userId: uuid('user_id').notNull(),
    signature: text().notNull(),
    total: integer().notNull(),
    approved: boolean().notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.userId, t.signature, t.total] })],
);

export const confirmations = ordering.table(
  'confirmations',
  {
    /** SHA-256 of the confirmation id. */
    hash: text().primaryKey(),
    userId: uuid('user_id').notNull(),
    cartVersion: integer('cart_version').notNull(),
    profileVersion: integer('profile_version').notNull(),
    total: integer().notNull(),
    highValueChallenged: boolean('high_value_challenged').notNull().default(false),
    /** The order as previewed, kept while it waits for the user's approval on the website. */
    awaiting: jsonb().$type<import('@twiggy/contracts').PendingApproval>(),
    expiresAt: time('expires_at').notNull(),
    usedAt: time('used_at'),
    orderId: uuid('order_id'),
    createdAt: time('created_at').notNull().defaultNow(),
  },
  (t) => [index().on(t.userId)],
);

export const orders = ordering.table(
  'orders',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    restaurantId: text('restaurant_id').notNull(),
    restaurantName: text('restaurant_name').notNull(),
    total: integer().notNull(),
    status: text({
      enum: ['PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'],
    }).notNull(),
    /** What was bought, at the price paid. Later menu changes do not alter it. */
    items: jsonb().$type<import('@twiggy/contracts').Order['items']>().notNull(),
    deliveryAddress: text('delivery_address').notNull(),
    etaMinutes: integer('eta_minutes').notNull(),
    placedAt: time('placed_at').notNull().defaultNow(),
    nextTransitionAt: time('next_transition_at'),
  },
  (t) => [index().on(t.userId, t.placedAt), index().on(t.nextTransitionAt)],
);

export const orderEvents = ordering.table(
  'order_events',
  {
    id: serial().primaryKey(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    status: text().notNull(),
    at: time('at').notNull().defaultNow(),
  },
  (t) => [index().on(t.orderId)],
);

export const groups = ordering.table('group_orders', {
  /** The secret in the invitation link. */
  code: text().primaryKey(),
  hostId: uuid('host_id').notNull(),
  city: text().notNull(),
  /** Set by the first dish. */
  restaurantId: text('restaurant_id'),
  version: integer().notNull().default(0),
  /** The host's open preview: only the hash of its confirmation id is kept. */
  confirmation: jsonb().$type<{
    hash: string;
    version: number;
    total: number;
    challenged: boolean;
    expiresAt: string;
  }>(),
  orderId: uuid('order_id'),
  expiresAt: time('expires_at').notNull(),
});

export const groupItems = ordering.table(
  'group_items',
  {
    code: text()
      .notNull()
      .references(() => groups.code, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull(),
    memberName: text('member_name').notNull(),
    dishId: text('dish_id').notNull(),
    quantity: integer().notNull(),
    addedAt: time('added_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.code, t.userId, t.dishId] })],
);
