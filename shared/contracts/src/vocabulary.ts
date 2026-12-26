/** The fixed words of the domain, and the only place free text is mapped onto them. */
import { z } from 'zod';

export const DIETS = ['veg', 'jain', 'eggetarian', 'nonveg'] as const;
export const VEG_TYPES = ['veg', 'egg', 'nonveg'] as const;
export const ALLERGENS = [
  'dairy',
  'egg',
  'gluten',
  'peanut',
  'shellfish',
  'soy',
  'tree_nut',
] as const;
export const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai', 'Pune'] as const;
export const CUISINES = [
  'Biryani',
  'Chinese',
  'Desserts',
  'Healthy',
  'North Indian',
  'Seafood',
  'South Indian',
  'Street Food',
] as const;

export const dietSchema = z.enum(DIETS);
export const vegTypeSchema = z.enum(VEG_TYPES);
export const allergenSchema = z.enum(ALLERGENS);
export const citySchema = z.enum(CITIES);

export type Diet = z.infer<typeof dietSchema>;
export type VegType = z.infer<typeof vegTypeSchema>;
export type Allergen = z.infer<typeof allergenSchema>;
export type City = z.infer<typeof citySchema>;

/** Used when a user has not saved a delivery address. */
export const CITY_CENTRES: Record<City, { lat: number; lng: number }> = {
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Delhi: { lat: 28.6139, lng: 77.209 },
  Hyderabad: { lat: 17.385, lng: 78.4867 },
  Chennai: { lat: 13.0827, lng: 80.2707 },
  Pune: { lat: 18.5204, lng: 73.8567 },
};

const CITY_ALIASES: Record<string, City> = {
  bengaluru: 'Bengaluru',
  bangalore: 'Bengaluru',
  blr: 'Bengaluru',
  mumbai: 'Mumbai',
  bombay: 'Mumbai',
  delhi: 'Delhi',
  'new delhi': 'Delhi',
  hyderabad: 'Hyderabad',
  chennai: 'Chennai',
  madras: 'Chennai',
  pune: 'Pune',
  poona: 'Pune',
};

const ALLERGEN_ALIASES: Record<string, readonly Allergen[]> = {
  dairy: ['dairy'],
  milk: ['dairy'],
  lactose: ['dairy'],
  egg: ['egg'],
  gluten: ['gluten'],
  wheat: ['gluten'],
  peanut: ['peanut'],
  groundnut: ['peanut'],
  shellfish: ['shellfish'],
  'shell fish': ['shellfish'],
  prawn: ['shellfish'],
  shrimp: ['shellfish'],
  crab: ['shellfish'],
  soy: ['soy'],
  soya: ['soy'],
  soybean: ['soy'],
  'tree nut': ['tree_nut'],
  treenut: ['tree_nut'],
  cashew: ['tree_nut'],
  almond: ['tree_nut'],
  walnut: ['tree_nut'],
  pistachio: ['tree_nut'],
  // "Nuts" is ambiguous, so it takes the stricter reading.
  nut: ['peanut', 'tree_nut'],
};

const tidy = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, ' ');

export function normaliseCity(value: string): City | undefined {
  return CITY_ALIASES[tidy(value)];
}

/** Maps what people type ("Peanuts", "tree nuts") onto data tags, and reports the rest. */
export function normaliseAllergens(values: readonly string[]): {
  known: Allergen[];
  unknown: string[];
} {
  const known = new Set<Allergen>();
  const unknown: string[] = [];
  for (const value of values) {
    const key = tidy(value);
    if (key === '' || key === 'none') continue;
    const match = ALLERGEN_ALIASES[key] ?? ALLERGEN_ALIASES[key.replace(/s$/, '')];
    if (match) for (const allergen of match) known.add(allergen);
    else unknown.push(value);
  }
  return { known: [...known].sort(), unknown };
}
