/**
 * The safety rules: what a user may be shown and may order. Search, menu, cart, preview and
 * place all come through this file, so no model or client can get round one of them.
 */
import type { Allergen, BlockReason, City, Diet, VegType } from '@twiggy/contracts';

export interface Eater {
  diet: Diet;
  allergens: readonly Allergen[];
  city: City;
}

export interface Edible {
  name: string;
  veg_type: VegType;
  jain_friendly: boolean;
  allergens: readonly string[];
}

export interface Venue {
  name: string;
  city: string;
  is_open: boolean;
  open_hours: string;
}

const DIET_ALLOWS: Record<Diet, (dish: Edible) => boolean> = {
  veg: (dish) => dish.veg_type === 'veg',
  jain: (dish) => dish.veg_type === 'veg' && dish.jain_friendly,
  eggetarian: (dish) => dish.veg_type !== 'nonveg',
  nonveg: () => true,
};

/** Reasons the dish itself is unsafe for this person. Empty means safe. */
export function dishBlocks(dish: Edible, eater: Pick<Eater, 'diet' | 'allergens'>): BlockReason[] {
  const reasons: BlockReason[] = [];
  if (!DIET_ALLOWS[eater.diet](dish))
    reasons.push({
      code: 'DIET_CONFLICT',
      message: `${dish.name} is not allowed on a ${eater.diet} diet.`,
    });
  const present = new Set(dish.allergens);
  // An egg dish is unsafe for an egg allergy even if the data forgot the tag.
  if (dish.veg_type === 'egg') present.add('egg');
  const hit = eater.allergens.filter((allergen) => present.has(allergen));
  if (hit.length > 0)
    reasons.push({
      code: 'ALLERGEN_CONFLICT',
      message: `${dish.name} contains ${hit.join(', ')}, which you are allergic to.`,
    });
  return reasons;
}

/** Minutes past midnight in India, whatever the server's time zone is. */
function indiaMinutes(at: Date): number {
  return (at.getUTCHours() * 60 + at.getUTCMinutes() + 330) % 1440;
}

export function withinHours(openHours: string, at: Date): boolean {
  const match = /^(\d{2}):(\d{2})-(\d{2}):(\d{2})$/.exec(openHours);
  if (!match) return false;
  const [, fromHour, fromMinute, toHour, toMinute] = match.map(Number) as number[];
  const from = fromHour! * 60 + fromMinute!;
  const to = toHour! * 60 + toMinute!;
  const now = indiaMinutes(at);
  // "18:00-02:00" runs past midnight.
  return from <= to ? now >= from && now < to : now >= from || now < to;
}

export function isOpen(venue: Venue, enforceHours: boolean, at = new Date()): boolean {
  return venue.is_open && (!enforceHours || withinHours(venue.open_hours, at));
}

/** Reasons the restaurant cannot take this person's order. */
export function venueBlocks(
  venue: Venue,
  eater: Pick<Eater, 'city'>,
  enforceHours: boolean,
  at = new Date(),
): BlockReason[] {
  const reasons: BlockReason[] = [];
  if (!isOpen(venue, enforceHours, at))
    reasons.push({ code: 'RESTAURANT_CLOSED', message: `${venue.name} is closed right now.` });
  if (venue.city !== eater.city)
    reasons.push({
      code: 'OUT_OF_CITY',
      message: `${venue.name} is in ${venue.city} and does not deliver to ${eater.city}.`,
    });
  return reasons;
}
