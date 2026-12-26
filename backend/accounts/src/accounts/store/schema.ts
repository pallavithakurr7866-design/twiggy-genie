import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgSchema,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export const identity = pgSchema('identity');

const id = () => uuid().primaryKey().defaultRandom();
const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();

export const users = identity.table('users', {
  id: id(),
  /** Accounts made by the evaluation endpoint have no email or password. */
  email: text().unique(),
  passwordHash: text('password_hash'),
  name: text().notNull().default(''),
  createdAt: createdAt(),
});

const owner = () =>
  uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' });

export const profiles = identity.table('profiles', {
  userId: owner().primaryKey(),
  diet: text({ enum: ['veg', 'jain', 'eggetarian', 'nonveg'] }).notNull(),
  allergens: text().array().notNull(),
  city: text().notNull(),
  budget: integer(),
  version: integer().notNull().default(1),
});

export const addresses = identity.table(
  'addresses',
  {
    id: id(),
    userId: owner(),
    label: text().notNull(),
    line: text().notNull(),
    lat: doublePrecision().notNull(),
    lng: doublePrecision().notNull(),
    isDefault: boolean('is_default').notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.userId)],
);

export const tokens = identity.table(
  'tokens',
  {
    /** SHA-256 of the bearer token. The token itself is never stored. */
    hash: text().primaryKey(),
    userId: owner(),
    scope: text({ enum: ['session', 'eval', 'assistant'] }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.userId)],
);
