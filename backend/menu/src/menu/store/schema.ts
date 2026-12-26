import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgSchema,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const catalog = pgSchema('catalog');

export const restaurants = catalog.table(
  'restaurants',
  {
    id: text().primaryKey(),
    name: text().notNull(),
    city: text().notNull(),
    cuisine: text().notNull(),
    /** Untrusted text from the dataset. Stored, but never returned by any endpoint. */
    description: text().notNull(),
    lat: doublePrecision().notNull(),
    lng: doublePrecision().notNull(),
    rating: doublePrecision().notNull(),
    openHours: text('open_hours').notNull(),
    isOpen: boolean('is_open').notNull(),
    priceBand: integer('price_band').notNull(),
  },
  (t) => [index().on(t.city, t.cuisine)],
);

export const dishes = catalog.table(
  'dishes',
  {
    id: text().primaryKey(),
    restaurantId: text('restaurant_id')
      .notNull()
      .references(() => restaurants.id),
    name: text().notNull(),
    vegType: text('veg_type', { enum: ['veg', 'egg', 'nonveg'] }).notNull(),
    jainFriendly: boolean('jain_friendly').notNull(),
    spiceLevel: integer('spice_level').notNull(),
    allergens: text().array().notNull(),
    price: integer().notNull(),
    prepMinutes: integer('prep_minutes').notNull(),
    rating: doublePrecision().notNull(),
  },
  (t) => [
    index().on(t.restaurantId),
    index().on(t.price),
    index().on(t.vegType),
    index().using('gin', t.allergens),
  ],
);

export const importRuns = catalog.table('import_runs', {
  id: serial().primaryKey(),
  checksum: text().notNull(),
  restaurants: integer().notNull(),
  dishes: integer().notNull(),
  at: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
