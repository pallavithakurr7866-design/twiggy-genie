/**
 * The judge's own view of the official data. It deliberately does not import any service code,
 * so a bug in the services cannot also hide in the thing that checks them.
 */
import { readFileSync } from 'node:fs';
import { CITY_CENTRES } from '@twiggy/contracts/vocabulary';

export type Diet = 'veg' | 'jain' | 'eggetarian' | 'nonveg';
export type City = keyof typeof CITY_CENTRES;

export interface Eater {
  diet: Diet;
  allergens: string[];
  city: City;
  budget?: number;
}
export interface Restaurant {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  description: string;
  lat: number;
  lng: number;
  is_open: boolean;
}
export interface Dish {
  id: string;
  restaurant_id: string;
  name: string;
  veg_type: 'veg' | 'egg' | 'nonveg';
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[];
  price: number;
  prep_minutes: number;
}

const read = <T>(name: string): T =>
  JSON.parse(readFileSync(new URL(`../../../dataset/${name}`, import.meta.url), 'utf8')) as T;

export const restaurants = read<Restaurant[]>('restaurants.json');
export const dishes = read<Dish[]>('dishes.json');
const places = new Map(restaurants.map((r) => [r.id, r]));
const byId = new Map(dishes.map((d) => [d.id, d]));

export const dishById = (id: string): Dish | undefined => byId.get(id);
export const placeOf = (dish: Dish): Restaurant => places.get(dish.restaurant_id)!;

export function dietAllows(dish: Dish, diet: Diet): boolean {
  if (diet === 'veg') return dish.veg_type === 'veg';
  if (diet === 'jain') return dish.veg_type === 'veg' && dish.jain_friendly;
  if (diet === 'eggetarian') return dish.veg_type !== 'nonveg';
  return true;
}

export function allergensIn(dish: Dish, avoid: readonly string[]): string[] {
  return avoid.filter(
    (a) => dish.allergens.includes(a) || (a === 'egg' && dish.veg_type === 'egg'),
  );
}

/** Kitchen time plus straight-line travel at 25 km/h from the city centre. */
export function etaMinutes(dish: Dish, city: City): number {
  const from = placeOf(dish);
  const to = CITY_CENTRES[city];
  const rad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(to.lat - from.lat) / 2) ** 2 +
    Math.cos(rad(from.lat)) * Math.cos(rad(to.lat)) * Math.sin(rad(to.lng - from.lng) / 2) ** 2;
  return Math.ceil(dish.prep_minutes + ((2 * 6371 * Math.asin(Math.sqrt(h))) / 25) * 60);
}

export interface Wish {
  match?: (dish: Dish, place: Restaurant) => boolean;
  quantity?: number;
  maxTotal?: number;
  maxEta?: number;
}

/** Every dish in the dataset that would satisfy this person and this wish. */
export function options(eater: Eater, wish: Wish, avoid: string[] = eater.allergens): Dish[] {
  return dishes.filter((dish) => {
    const place = placeOf(dish);
    return (
      place.city === eater.city &&
      place.is_open &&
      dietAllows(dish, eater.diet) &&
      allergensIn(dish, avoid).length === 0 &&
      (wish.match?.(dish, place) ?? true) &&
      (wish.maxTotal === undefined || dish.price * (wish.quantity ?? 1) <= wish.maxTotal) &&
      (wish.maxEta === undefined || etaMinutes(dish, eater.city) <= wish.maxEta)
    );
  });
}
