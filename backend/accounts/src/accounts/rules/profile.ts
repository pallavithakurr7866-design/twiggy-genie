import {
  ALLERGENS,
  CITIES,
  CITY_CENTRES,
  type City,
  normaliseAllergens,
  normaliseCity,
} from '@twiggy/contracts';
import { AppError } from '@twiggy/service-kit';

/** Turns typed words into the data's vocabulary. Nothing unrecognised is silently dropped. */
export function normaliseProfile(input: {
  diet: 'veg' | 'jain' | 'eggetarian' | 'nonveg';
  allergens: string[];
  city: string;
  budget?: number | null;
}) {
  const city = normaliseCity(input.city);
  if (!city) throw new AppError('UNKNOWN_CITY', `We deliver only in ${CITIES.join(', ')}.`);
  const { known, unknown } = normaliseAllergens(input.allergens);
  if (unknown.length > 0)
    throw new AppError(
      'UNKNOWN_ALLERGEN',
      `We cannot check for: ${unknown.join(', ')}. Supported allergens: ${ALLERGENS.join(', ')}.`,
    );
  return { diet: input.diet, allergens: known, city, budget: input.budget ?? null };
}

export function deliveryLocation(
  city: City,
  address: { label: string; line: string; lat: number; lng: number } | undefined,
) {
  if (address)
    return { lat: address.lat, lng: address.lng, label: `${address.label}: ${address.line}` };
  return { ...CITY_CENTRES[city], label: `${city} city centre` };
}
