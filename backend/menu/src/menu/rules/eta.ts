const SPEED_KMH = 25;
const EARTH_KM = 6371;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

export function distanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const h =
    Math.sin(radians(b.lat - a.lat) / 2) ** 2 +
    Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(radians(b.lng - a.lng) / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(h));
}

/** Kitchen time plus straight-line travel, rounded up so a promise is not optimistic. */
export function etaMinutes(
  prepMinutes: number,
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
): number {
  return Math.ceil(prepMinutes + (distanceKm(from, to) / SPEED_KMH) * 60);
}
