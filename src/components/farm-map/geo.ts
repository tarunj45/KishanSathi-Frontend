/**
 * Client-side geometry for the live "Draw field" preview.
 *
 * Uses the same spherical formula as the backend (Chamberlain & Duquette /
 * Mapbox geojson-area) so the area shown while drawing matches what the
 * server stores after saving. Points here are `[lat, lng]` (Leaflet order);
 * conversion to GeoJSON `[lon, lat]` happens in `toGeoPolygon`.
 */

import type { GeoPolygon, LonLat } from "@/lib/farm-map-client";

export type LatLng = [number, number];

const R_AREA = 6378137;
const R_MEAN = 6371008.8;
export const SQ_M_PER_ACRE = 4046.8564224;
export const SQ_M_PER_HECTARE = 10000;

const rad = (d: number) => (d * Math.PI) / 180;

/** Area in m² of a polygon given as open `[lat, lng]` vertices. */
export function polygonAreaSqM(points: LatLng[]): number {
  if (points.length < 3) return 0;
  const ring: LonLat[] = points.map(([lat, lng]) => [lng, lat]);
  ring.push(ring[0]);
  const n = ring.length;
  let total = 0;
  for (let i = 0; i < n; i += 1) {
    let lower: number;
    let middle: number;
    let upper: number;
    if (i === n - 2) {
      lower = n - 2;
      middle = n - 1;
      upper = 0;
    } else if (i === n - 1) {
      lower = n - 1;
      middle = 0;
      upper = 1;
    } else {
      lower = i;
      middle = i + 1;
      upper = i + 2;
    }
    total +=
      (rad(ring[upper][0]) - rad(ring[lower][0])) * Math.sin(rad(ring[middle][1]));
  }
  return Math.abs((total * R_AREA * R_AREA) / 2);
}

export function distanceM(a: LatLng, b: LatLng): number {
  const dphi = rad(b[0] - a[0]);
  const dl = rad(b[1] - a[1]);
  const h =
    Math.sin(dphi / 2) ** 2 +
    Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dl / 2) ** 2;
  return 2 * R_MEAN * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Perimeter in metres of an open `[lat, lng]` polygon (closing edge included). */
export function polygonPerimeterM(points: LatLng[]): number {
  if (points.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < points.length; i += 1) {
    const next = points[(i + 1) % points.length];
    if (i === points.length - 1 && points.length < 3) break;
    total += distanceM(points[i], next);
  }
  return total;
}

/** GeoJSON Polygon (closed ring, `[lon, lat]`) from open `[lat, lng]` points. */
export function toGeoPolygon(points: LatLng[]): GeoPolygon {
  const ring: LonLat[] = points.map(([lat, lng]) => [
    Number(lng.toFixed(7)),
    Number(lat.toFixed(7)),
  ]);
  if (ring.length) ring.push([ring[0][0], ring[0][1]]);
  return { type: "Polygon", coordinates: [ring] };
}

/** Open `[lat, lng]` points from a stored GeoJSON polygon. */
export function fromGeoPolygon(poly: GeoPolygon): LatLng[] {
  const ring = poly.coordinates?.[0] ?? [];
  const pts: LatLng[] = ring.map(([lon, lat]) => [lat, lon]);
  if (
    pts.length > 1 &&
    pts[0][0] === pts[pts.length - 1][0] &&
    pts[0][1] === pts[pts.length - 1][1]
  ) {
    pts.pop();
  }
  return pts;
}

export function formatAcres(acres: number): string {
  if (acres >= 100) return acres.toFixed(0);
  if (acres >= 10) return acres.toFixed(1);
  return acres.toFixed(2);
}

export function formatMetres(m: number): string {
  if (m >= 1000) return `${(m / 1000).toFixed(2)} km`;
  return `${Math.round(m)} m`;
}
