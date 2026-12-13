import { MAX_DISTANCE_METERS } from "../constants/platforms.js";

/**
 * Computes great-circle distance in meters between two lat/lng coordinates.
 */
export function haversineMeters(lat1, lng1, lat2, lng2) {
  if (
    typeof lat1 !== "number" ||
    typeof lng1 !== "number" ||
    typeof lat2 !== "number" ||
    typeof lng2 !== "number"
  ) {
    return Infinity;
  }

  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function isWithinRadius(order, userCoords, maxMeters = MAX_DISTANCE_METERS) {
  if (!order || !userCoords) return false;
  const dist = haversineMeters(userCoords.lat, userCoords.lng, order.lat, order.lng);
  return dist <= maxMeters;
}
