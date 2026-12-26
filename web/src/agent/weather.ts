/**
 * A rough idea of the weather, used only to suggest food. Only a city centre rounded to about
 * ten kilometres is sent, never anything about the user. WEATHER_URL=off turns it off.
 */
import { CITY_CENTRES, type City } from '@twiggy/contracts/vocabulary';

const KEEP_MS = 30 * 60_000;
const cache = new Map<City, { at: number; value: string | undefined }>();

export function describe(celsius: number, rainMm: number): string {
  if (rainMm > 0.2) return 'raining';
  if (celsius >= 32) return 'hot';
  if (celsius <= 18) return 'cool';
  return 'mild';
}

export async function weatherIn(city: City, now = Date.now()): Promise<string | undefined> {
  const base = process.env['WEATHER_URL'] || 'https://api.open-meteo.com/v1/forecast';
  if (base === 'off') return undefined;
  const known = cache.get(city);
  if (known && now - known.at < KEEP_MS) return known.value;
  const { lat, lng } = CITY_CENTRES[city];
  let value: string | undefined;
  try {
    const url = `${base}?latitude=${lat.toFixed(1)}&longitude=${lng.toFixed(1)}&current=temperature_2m,precipitation`;
    const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
    const { current } = (await response.json()) as {
      current?: { temperature_2m: number; precipitation: number };
    };
    if (current) value = describe(current.temperature_2m, current.precipitation);
  } catch {
    // A suggestion is not worth making the user wait or fail for.
  }
  cache.set(city, { at: now, value });
  return value;
}
