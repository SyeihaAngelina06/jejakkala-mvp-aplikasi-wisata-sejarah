import type { LatLng } from './types';

/** Radius untuk membuka misi (meter) */
export const UNLOCK_RADIUS_M = 100;

/**
 * Rumus Haversine: jarak garis lurus di permukaan bumi antara dua titik.
 * Hasil dalam meter.
 */
export function haversineMeters(a: LatLng, b: LatLng): number {
  const R = 6371000; // jari-jari bumi (meter)
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(meters < 10000 ? 1 : 0)} km`;
}

/** Tautan rute jalan kaki di Google Maps */
export function googleMapsRouteUrl(dest: LatLng, origin?: LatLng | null): string {
  const params = new URLSearchParams({
    api: '1',
    destination: `${dest.lat},${dest.lng}`,
    travelmode: 'walking',
  });
  if (origin) params.set('origin', `${origin.lat},${origin.lng}`);
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
