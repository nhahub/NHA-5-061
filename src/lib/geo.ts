// Distance between two points on Earth (the Haversine formula), in kilometers.

const EARTH_RADIUS_KM = 6371;

/** Degrees -> radians (the math functions need radians). */
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Straight-line distance in km between two points (latitude, longitude). */
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}
