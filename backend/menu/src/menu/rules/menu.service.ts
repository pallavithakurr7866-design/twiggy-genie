import { Inject, Injectable } from '@nestjs/common';
import {
  type Allergen,
  type City,
  type DishView,
  type MenuRequest,
  normaliseAllergens,
  type Quote,
  type QuoteRequest,
  type SearchRequest,
  type UserContext,
} from '@twiggy/contracts';
import { AppError, type Database } from '@twiggy/service-kit';
import { eq, inArray } from 'drizzle-orm';
import { config } from '../../config.js';
import { dishBlocks, isOpen, venueBlocks } from '../../eligibility/rules/eligibility.js';
import * as schema from '../store/schema.js';
import { etaMinutes } from './eta.js';
import { matchesQuery } from './match.js';

export const DB = Symbol('database');
const { restaurants, dishes } = schema;
const MAX_RESTAURANTS = 8;
const MAX_DISHES_EACH = 5;

type Restaurant = typeof restaurants.$inferSelect;
type Dish = typeof dishes.$inferSelect;

const venue = (r: Restaurant) => ({
  name: r.name,
  city: r.city,
  is_open: r.isOpen,
  open_hours: r.openHours,
});

const edible = (d: Dish) => ({
  name: d.name,
  veg_type: d.vegType,
  jain_friendly: d.jainFriendly,
  allergens: d.allergens,
});

const summary = (r: Restaurant) => ({
  restaurant_id: r.id,
  name: r.name,
  city: r.city as City,
  cuisine: r.cuisine,
  rating: r.rating,
  open: isOpen(venue(r), config.ENFORCE_OPENING_HOURS),
  open_hours: r.openHours,
});

const view = (d: Dish, r: Restaurant, user: UserContext): DishView => ({
  dish_id: d.id,
  name: d.name,
  price: d.price,
  veg_type: d.vegType,
  jain_friendly: d.jainFriendly,
  spice_level: d.spiceLevel,
  allergens: d.allergens as Allergen[],
  rating: d.rating,
  eta_minutes: etaMinutes(d.prepMinutes, r, user.location),
});

/** The saved allergies plus any named for this one request. */
function avoiding(user: UserContext, extra: string[] | undefined) {
  const { known, unknown } = normaliseAllergens(extra ?? []);
  if (unknown.length > 0)
    throw new AppError('UNKNOWN_ALLERGEN', `We cannot check for: ${unknown.join(', ')}.`);
  return { diet: user.diet, allergens: [...new Set([...user.allergens, ...known])] };
}

/** Filters the user chose, as opposed to the safety rules they cannot switch off. */
function wanted(dish: DishView, filters: MenuRequest): boolean {
  return (
    (!filters.veg_only || dish.veg_type === 'veg') &&
    (filters.min_spice === undefined || dish.spice_level >= filters.min_spice) &&
    (filters.max_price === undefined || dish.price <= filters.max_price) &&
    (filters.max_eta_minutes === undefined || dish.eta_minutes <= filters.max_eta_minutes)
  );
}

@Injectable()
export class MenuService {
  constructor(@Inject(DB) private readonly db: Database<typeof schema>) {}

  async search(user: UserContext, filters: SearchRequest) {
    const rows = await this.db
      .select()
      .from(dishes)
      .innerJoin(restaurants, eq(restaurants.id, dishes.restaurantId))
      .where(eq(restaurants.city, user.city));
    const eater = avoiding(user, filters.exclude_allergens);
    const cuisine = filters.cuisine?.trim().toLowerCase();
    const closed = new Set<string>();
    let unsafe = 0;
    const found = new Map<string, { restaurant: Restaurant; dishes: DishView[] }>();

    for (const { dishes: dish, restaurants: place } of rows) {
      if (cuisine && !place.cuisine.toLowerCase().includes(cuisine)) continue;
      if (filters.min_rating !== undefined && place.rating < filters.min_rating) continue;
      if (!matchesQuery(filters.query, `${dish.name} ${place.name} ${place.cuisine}`)) continue;
      const shown = view(dish, place, user);
      if (!wanted(shown, filters)) continue;
      if (dishBlocks(edible(dish), eater).length > 0) {
        unsafe += 1;
        continue;
      }
      if (!isOpen(venue(place), config.ENFORCE_OPENING_HOURS)) {
        closed.add(place.name);
        continue;
      }
      const entry = found.get(place.id) ?? { restaurant: place, dishes: [] };
      entry.dishes.push(shown);
      found.set(place.id, entry);
    }

    const order: Record<
      NonNullable<SearchRequest['sort']>,
      (a: DishView, b: DishView) => number
    > = {
      rating: (a, b) => b.rating - a.rating || a.price - b.price,
      price: (a, b) => a.price - b.price || b.rating - a.rating,
      eta: (a, b) => a.eta_minutes - b.eta_minutes || b.rating - a.rating,
    };
    const byDish = order[filters.sort ?? 'rating'];
    const all = [...found.values()];
    for (const entry of all) entry.dishes.sort(byDish);
    all.sort((a, b) =>
      filters.sort && filters.sort !== 'rating'
        ? byDish(a.dishes[0]!, b.dishes[0]!)
        : b.restaurant.rating - a.restaurant.rating ||
          a.restaurant.id.localeCompare(b.restaurant.id),
    );
    const total = all.reduce((sum, entry) => sum + entry.dishes.length, 0);

    const notes: string[] = [];
    if (total === 0) {
      notes.push(`Nothing in ${user.city} matches all of these filters.`);
      if (unsafe > 0) notes.push(`${unsafe} matches were hidden by the diet or allergen rules.`);
      notes.push('Tell the user, and search again more broadly before offering anything else.');
    }
    if (closed.size > 0 && (total === 0 || filters.query))
      notes.push(`Closed right now: ${[...closed].slice(0, 5).join(', ')}.`);

    return {
      restaurants: all.slice(0, MAX_RESTAURANTS).map((entry) => ({
        ...summary(entry.restaurant),
        dishes: entry.dishes.slice(0, MAX_DISHES_EACH),
      })),
      total_matches: total,
      notice: notes.length > 0 ? notes.join(' ') : undefined,
    };
  }

  async menu(user: UserContext, restaurantId: string, filters: MenuRequest) {
    const [place] = await this.db
      .select()
      .from(restaurants)
      .where(eq(restaurants.id, restaurantId));
    if (!place) throw new AppError('NOT_FOUND', `There is no restaurant ${restaurantId}.`);
    const rows = await this.db.select().from(dishes).where(eq(dishes.restaurantId, restaurantId));
    const eater = avoiding(user, filters.exclude_allergens);
    const safe = rows.filter((dish) => dishBlocks(edible(dish), eater).length === 0);
    return {
      restaurant: { ...summary(place), delivers_to_you: place.city === user.city },
      dishes: safe
        .filter((dish) => matchesQuery(filters.query, dish.name))
        .map((dish) => view(dish, place, user))
        .filter((dish) => wanted(dish, filters))
        .sort((a, b) => a.name.localeCompare(b.name) || a.price - b.price),
      hidden_for_safety: rows.length - safe.length,
    };
  }

  /** Current names and prices for a cart, with everything that stops each line. */
  async quote(user: UserContext, items: QuoteRequest['items']): Promise<Quote> {
    const ids = items.map((item) => item.dish_id);
    const rows = await this.db
      .select()
      .from(dishes)
      .innerJoin(restaurants, eq(restaurants.id, dishes.restaurantId))
      .where(inArray(dishes.id, ids));
    const byId = new Map(rows.map((row) => [row.dishes.id, row]));
    const missing = ids.filter((id) => !byId.has(id));
    if (missing.length > 0) throw new AppError('NOT_FOUND', `No such dish: ${missing.join(', ')}.`);
    const places = new Set(rows.map((row) => row.restaurants.id));
    if (places.size > 1)
      throw new AppError(
        'DIFFERENT_RESTAURANT',
        'A cart holds dishes from one restaurant. Ask the user which to keep.',
      );
    const place = rows[0]!.restaurants;
    const venueProblems = venueBlocks(venue(place), user, config.ENFORCE_OPENING_HOURS);
    const lines = items.map(({ dish_id, quantity, eater }) => {
      const dish = byId.get(dish_id)!.dishes;
      return {
        dish_id,
        name: dish.name,
        quantity,
        unit_price: dish.price,
        line_total: dish.price * quantity,
        veg_type: dish.vegType,
        allergens: dish.allergens as Allergen[],
        blocked_by: [...venueProblems, ...dishBlocks(edible(dish), eater ?? user)],
      };
    });
    return {
      restaurant: { id: place.id, name: place.name },
      items: lines,
      total: lines.reduce((sum, line) => sum + line.line_total, 0),
      eta_minutes: etaMinutes(
        Math.max(...items.map((item) => byId.get(item.dish_id)!.dishes.prepMinutes)),
        place,
        user.location,
      ),
    };
  }
}
