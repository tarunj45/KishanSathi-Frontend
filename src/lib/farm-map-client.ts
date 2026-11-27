"use client";

/**
 * Client for the FastAPI farm-map endpoints (fields, pest heatmap, mandis,
 * overview). Mirrors the conventions in `expense-client.ts`: talks to
 * NEXT_PUBLIC_API_BASE_URL, maps snake_case backend fields to camelCase, and
 * attaches the bearer token on every call.
 *
 * Boundaries are GeoJSON Polygons, so coordinates are `[lon, lat]`.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export type LonLat = [number, number];

export interface GeoPolygon {
  type: "Polygon";
  coordinates: LonLat[][];
}

export interface BighaNote {
  state: string | null;
  bigha: number;
  sqMPerBigha: number;
}

export interface FarmField {
  id: string;
  name: string;
  crop: string | null;
  boundary: GeoPolygon;
  areaSqM: number;
  areaAcres: number;
  areaHectares: number;
  bigha: BighaNote | null;
  perimeterM: number;
  centroidLat: number;
  centroidLon: number;
  soilType: string | null;
  irrigation: string | null;
  color: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FarmFieldInput {
  name: string;
  crop?: string | null;
  boundary: GeoPolygon;
  soilType?: string | null;
  irrigation?: string | null;
  color: string;
  notes?: string | null;
}

export type HeatLevel = "low" | "medium" | "high";

export interface PestHeatCell {
  cellId: string;
  lat: number;
  lon: number;
  sizeKm: number;
  reportCount: number;
  weight: number;
  intensity: number;
  level: HeatLevel;
  topPestKey: string;
  topPestName: string;
  topPestNameHi: string;
  pestCount: number;
  maxSeverity: string;
  latestObservedOn: string;
  distanceKm: number;
}

export interface PestHeatmap {
  centerLat: number;
  centerLon: number;
  radiusKm: number;
  windowDays: number;
  cellSizeKm: number;
  totalReports: number;
  cells: PestHeatCell[];
}

export interface Mandi {
  name: string;
  district: string;
  state: string;
  lat: number;
  lon: number;
  commodities: string[];
  distanceKm: number;
  directionsUrl: string;
}

export interface MandiList {
  centerLat: number;
  centerLon: number;
  radiusKm: number;
  mandis: Mandi[];
}

export interface FarmMapOverview {
  centerLat: number;
  centerLon: number;
  centerSource: "profile" | "fields" | "state" | "india";
  zoom: number;
  locationLabel: string | null;
  state: string | null;
  profileLandAcres: number | null;
  totalMappedAcres: number;
  totalMappedHectares: number;
  mappedPct: number | null;
  fieldsCount: number;
  crops: string[];
  nearbyPestCells: number;
  nearbyPestReports: number;
  nearestMandi: Mandi | null;
  mandisWithin50km: number;
  soilTypes: string[];
  irrigationTypes: string[];
  colors: string[];
}

// --- Backend (snake_case) shapes -------------------------------------------

interface BackendField {
  id: string;
  name: string;
  crop: string | null;
  boundary: GeoPolygon;
  area_sq_m: number;
  area_acres: number;
  area_hectares: number;
  bigha: { state: string | null; bigha: number; sq_m_per_bigha: number } | null;
  perimeter_m: number;
  centroid_lat: number;
  centroid_lon: number;
  soil_type: string | null;
  irrigation: string | null;
  color: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

interface BackendCell {
  cell_id: string;
  lat: number;
  lon: number;
  size_km: number;
  report_count: number;
  weight: number;
  intensity: number;
  level: HeatLevel;
  top_pest_key: string;
  top_pest_name: string;
  top_pest_name_hi: string;
  pest_count: number;
  max_severity: string;
  latest_observed_on: string;
  distance_km: number;
}

interface BackendMandi {
  name: string;
  district: string;
  state: string;
  lat: number;
  lon: number;
  commodities: string[];
  distance_km: number;
  directions_url: string;
}

interface BackendOverview {
  center_lat: number;
  center_lon: number;
  center_source: FarmMapOverview["centerSource"];
  zoom: number;
  location_label: string | null;
  state: string | null;
  profile_land_acres: number | null;
  total_mapped_acres: number;
  total_mapped_hectares: number;
  mapped_pct: number | null;
  fields_count: number;
  crops: string[];
  nearby_pest_cells: number;
  nearby_pest_reports: number;
  nearest_mandi: BackendMandi | null;
  mandis_within_50km: number;
  soil_types: string[];
  irrigation_types: string[];
  colors: string[];
}

function mapField(f: BackendField): FarmField {
  return {
    id: f.id,
    name: f.name,
    crop: f.crop,
    boundary: f.boundary,
    areaSqM: Number(f.area_sq_m),
    areaAcres: Number(f.area_acres),
    areaHectares: Number(f.area_hectares),
    bigha: f.bigha
      ? {
          state: f.bigha.state,
          bigha: Number(f.bigha.bigha),
          sqMPerBigha: Number(f.bigha.sq_m_per_bigha),
        }
      : null,
    perimeterM: Number(f.perimeter_m),
    centroidLat: Number(f.centroid_lat),
    centroidLon: Number(f.centroid_lon),
    soilType: f.soil_type,
    irrigation: f.irrigation,
    color: f.color,
    notes: f.notes,
    createdAt: f.created_at,
    updatedAt: f.updated_at,
  };
}

function mapCell(c: BackendCell): PestHeatCell {
  return {
    cellId: c.cell_id,
    lat: c.lat,
    lon: c.lon,
    sizeKm: c.size_km,
    reportCount: c.report_count,
    weight: c.weight,
    intensity: c.intensity,
    level: c.level,
    topPestKey: c.top_pest_key,
    topPestName: c.top_pest_name,
    topPestNameHi: c.top_pest_name_hi,
    pestCount: c.pest_count,
    maxSeverity: c.max_severity,
    latestObservedOn: c.latest_observed_on,
    distanceKm: c.distance_km,
  };
}

function mapMandi(m: BackendMandi): Mandi {
  return {
    name: m.name,
    district: m.district,
    state: m.state,
    lat: m.lat,
    lon: m.lon,
    commodities: m.commodities ?? [],
    distanceKm: m.distance_km,
    directionsUrl: m.directions_url,
  };
}

function parseError(data: unknown): string {
  const detail = (data as { detail?: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) {
    return String(detail[0].msg).replace(/^Value error, /, "");
  }
  return "Something went wrong. Please try again.";
}

async function request<T>(
  token: string,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...init.headers,
      },
    });
  } catch {
    throw new Error(
      "Cannot reach the server. Please check your connection and try again.",
    );
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseError(data));
  return data as T;
}

function toPayload(input: FarmFieldInput) {
  return {
    name: input.name,
    crop: input.crop ?? null,
    boundary: input.boundary,
    soil_type: input.soilType ?? null,
    irrigation: input.irrigation ?? null,
    color: input.color,
    notes: input.notes ?? null,
  };
}

/** Map centre, mapped vs declared land, and counts for every layer. */
export async function apiGetFarmMapOverview(
  token: string,
): Promise<FarmMapOverview> {
  const b = await request<BackendOverview>(token, "/farm-map/overview");
  return {
    centerLat: b.center_lat,
    centerLon: b.center_lon,
    centerSource: b.center_source,
    zoom: b.zoom,
    locationLabel: b.location_label,
    state: b.state,
    profileLandAcres:
      b.profile_land_acres == null ? null : Number(b.profile_land_acres),
    totalMappedAcres: Number(b.total_mapped_acres),
    totalMappedHectares: Number(b.total_mapped_hectares),
    mappedPct: b.mapped_pct == null ? null : Number(b.mapped_pct),
    fieldsCount: b.fields_count,
    crops: b.crops ?? [],
    nearbyPestCells: b.nearby_pest_cells,
    nearbyPestReports: b.nearby_pest_reports,
    nearestMandi: b.nearest_mandi ? mapMandi(b.nearest_mandi) : null,
    mandisWithin50km: b.mandis_within_50km,
    soilTypes: b.soil_types ?? [],
    irrigationTypes: b.irrigation_types ?? [],
    colors: b.colors ?? [],
  };
}

/** All fields the farmer has drawn. */
export async function apiListFields(token: string): Promise<FarmField[]> {
  const body = await request<BackendField[]>(token, "/farm-map/fields");
  return (body ?? []).map(mapField);
}

/** Save a newly drawn field (area is measured by the server). */
export async function apiCreateField(
  token: string,
  input: FarmFieldInput,
): Promise<FarmField> {
  const body = await request<BackendField>(token, "/farm-map/fields", {
    method: "POST",
    body: JSON.stringify(toPayload(input)),
  });
  return mapField(body);
}

/** Edit a field's details or boundary. */
export async function apiUpdateField(
  token: string,
  id: string,
  input: FarmFieldInput,
): Promise<FarmField> {
  const body = await request<BackendField>(token, `/farm-map/fields/${id}`, {
    method: "PUT",
    body: JSON.stringify(toPayload(input)),
  });
  return mapField(body);
}

/** Delete a field. */
export async function apiDeleteField(token: string, id: string): Promise<void> {
  await request<void>(token, `/farm-map/fields/${id}`, { method: "DELETE" });
}

/** Anonymised ~2 km pest heatmap around the farm. */
export async function apiGetPestHeatmap(
  token: string,
  radiusKm = 25,
): Promise<PestHeatmap> {
  const b = await request<{
    center_lat: number;
    center_lon: number;
    radius_km: number;
    window_days: number;
    cell_size_km: number;
    total_reports: number;
    cells: BackendCell[];
  }>(token, `/farm-map/pest-heatmap?radius_km=${radiusKm}`);
  return {
    centerLat: b.center_lat,
    centerLon: b.center_lon,
    radiusKm: b.radius_km,
    windowDays: b.window_days,
    cellSizeKm: b.cell_size_km,
    totalReports: b.total_reports,
    cells: (b.cells ?? []).map(mapCell),
  };
}

/** Major APMC mandis near the farm, nearest first. */
export async function apiGetNearbyMandis(
  token: string,
  radiusKm = 150,
  limit = 10,
): Promise<MandiList> {
  const b = await request<{
    center_lat: number;
    center_lon: number;
    radius_km: number;
    mandis: BackendMandi[];
  }>(token, `/farm-map/mandis?radius_km=${radiusKm}&limit=${limit}`);
  return {
    centerLat: b.center_lat,
    centerLon: b.center_lon,
    radiusKm: b.radius_km,
    mandis: (b.mandis ?? []).map(mapMandi),
  };
}
