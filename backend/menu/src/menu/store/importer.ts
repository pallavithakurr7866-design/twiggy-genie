import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ALLERGENS, CITIES, dishIdSchema, restaurantIdSchema, VEG_TYPES } from '@twiggy/contracts';
import type { Database } from '@twiggy/service-kit';
import { desc, getTableColumns, sql } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';
import { z } from 'zod';
import * as schema from './schema.js';

const restaurantRow = z.object({
  id: restaurantIdSchema,
  name: z.string().min(1),
  city: z.enum(CITIES),
  cuisine: z.string().min(1),
  description: z.string(),
  lat: z.number(),
  lng: z.number(),
  rating: z.number(),
  open_hours: z.string(),
  is_open: z.boolean(),
  price_band: z.int(),
});
const dishRow = z.object({
  id: dishIdSchema,
  restaurant_id: restaurantIdSchema,
  name: z.string().min(1),
  veg_type: z.enum(VEG_TYPES),
  jain_friendly: z.boolean(),
  spice_level: z.int().min(0).max(5),
  // An allergen we do not know would slip past every filter, so it stops the import.
  allergens: z.array(z.enum(ALLERGENS)),
  price: z.int().positive(),
  prep_minutes: z.int().positive(),
  rating: z.number(),
});

/** Overwrites every column except the id with the incoming row. */
const overwrite = (table: PgTable) =>
  Object.fromEntries(
    Object.entries(getTableColumns(table))
      .filter(([key]) => key !== 'id')
      .map(([key, column]) => [key, sql.raw(`excluded."${column.name}"`)]),
  );

/**
 * Loads the official dataset. Safe to run on every start: ids are kept, rows are upserted in
 * one transaction, and an unchanged file does nothing.
 */
export async function importDataset(db: Database<typeof schema>, directory: string) {
  const files = await Promise.all(
    ['restaurants.json', 'dishes.json'].map((name) => readFile(join(directory, name), 'utf8')),
  );
  const checksum = createHash('sha256').update(files.join('\n')).digest('hex');
  const [last] = await db
    .select()
    .from(schema.importRuns)
    .orderBy(desc(schema.importRuns.id))
    .limit(1);
  if (last?.checksum === checksum) return { ...last, changed: false };

  const restaurants = z.array(restaurantRow).parse(JSON.parse(files[0]!));
  const dishes = z.array(dishRow).parse(JSON.parse(files[1]!));
  await db.transaction(async (tx) => {
    await tx
      .insert(schema.restaurants)
      .values(
        restaurants.map((r) => ({
          ...r,
          openHours: r.open_hours,
          isOpen: r.is_open,
          priceBand: r.price_band,
        })),
      )
      .onConflictDoUpdate({ target: schema.restaurants.id, set: overwrite(schema.restaurants) });
    for (let start = 0; start < dishes.length; start += 500) {
      await tx
        .insert(schema.dishes)
        .values(
          dishes.slice(start, start + 500).map((d) => ({
            ...d,
            restaurantId: d.restaurant_id,
            vegType: d.veg_type,
            jainFriendly: d.jain_friendly,
            spiceLevel: d.spice_level,
            prepMinutes: d.prep_minutes,
          })),
        )
        .onConflictDoUpdate({ target: schema.dishes.id, set: overwrite(schema.dishes) });
    }
    await tx
      .insert(schema.importRuns)
      .values({ checksum, restaurants: restaurants.length, dishes: dishes.length });
  });
  return { checksum, restaurants: restaurants.length, dishes: dishes.length, changed: true };
}
