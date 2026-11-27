"use client";

/**
 * Client for the FastAPI pest-alert endpoints. Mirrors the conventions in
 * `irrigation-client.ts`: talks to NEXT_PUBLIC_API_BASE_URL, maps snake_case
 * backend fields to camelCase, and attaches the bearer token on every call.
 *
 * Risk *drivers* arrive as stable codes (not sentences) so the UI can explain
 * why a pest is risky in Hindi or English. Pest names, symptoms and control
 * measures arrive bilingually from the backend knowledge base — they are
 * agronomic data, not UI copy, so they are not duplicated in the strings block.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export type Severity = "low" | "medium" | "high";
export type RiskLevel = "low" | "medium" | "high";
export type ReportStatus = "active" | "treated" | "resolved";
export type Trend = "rising" | "steady" | "easing";
export type PestKind =
  | "insect"
  | "mite"
  | "fungal"
  | "bacterial"
  | "viral"
  | "nematode";

/* --- App types ------------------------------------------------------------ */

export interface RiskDriver {
  code: string;
  severity: Severity;
  value: number | null;
}

export interface NearbySighting {
  distanceKm: number;
  direction: string;
  severity: Severity;
  observedOn: string;
  daysAgo: number;
  cropKey: string | null;
  cropName: string | null;
  place: string | null;
  areaAffectedAcres: number | null;
}

export interface NearbyOutbreak {
  pestKey: string;
  reportCount: number;
  farmerCount: number;
  nearestKm: number;
  withinSpreadRange: boolean;
  highSeverityCount: number;
  latestObservedOn: string;
  trend: Trend;
  districts: string[];
  sightings: NearbySighting[];
}

export interface PestControl {
  organic: string[];
  organicHi: string[];
  chemical: string[];
  chemicalHi: string[];
}

export interface PestAlert {
  pestKey: string;
  name: string;
  nameHi: string;
  kind: PestKind;
  riskScore: number;
  riskLevel: RiskLevel;
  crops: string[];
  cropKeys: string[];
  drivers: RiskDriver[];
  nearby: NearbyOutbreak | null;
  scouting: string;
  scoutingHi: string;
  symptoms: string[];
  symptomsHi: string[];
  control: PestControl;
  reportedByMe: boolean;
}

export interface PestReport {
  id: string;
  pestKey: string;
  pestName: string | null;
  pestNameHi: string | null;
  cropKey: string | null;
  cropName: string | null;
  severity: Severity;
  status: ReportStatus;
  observedOn: string;
  areaAffectedAcres: number | null;
  village: string | null;
  district: string | null;
  state: string | null;
  notes: string | null;
  createdAt: string;
}

export interface PestOption {
  key: string;
  name: string;
  nameHi: string;
  kind: PestKind;
  crops: string[];
}

export interface CropOption {
  key: string;
  name: string;
}

export interface PestOptions {
  pests: PestOption[];
  crops: CropOption[];
  severities: string[];
  defaultRadiusKm: number;
  maxRadiusKm: number;
}

export interface NeighbourhoodSummary {
  radiusKm: number;
  latitude: number;
  longitude: number;
  locationLabel: string;
  farmersInRange: number;
  reportsInRange: number;
  pestsInRange: number;
  districtsInRange: string[];
  nearestReportKm: number | null;
}

export interface PestOverview {
  refreshedAt: string;
  nextRefreshAt: string;
  refreshIntervalMinutes: number;
  neighbourhood: NeighbourhoodSummary;
  alerts: PestAlert[];
  highRiskCount: number;
  myReports: PestReport[];
  options: PestOptions;
  temperatureC: number | null;
  humidityPct: number | null;
  rainNext48hMm: number | null;
  soilMoisturePct: number | null;
  condition: string | null;
  season: string | null;
}

export interface PestReportInput {
  pestKey: string;
  cropKey?: string | null;
  severity: Severity;
  observedOn?: string | null;
  areaAffectedAcres?: number | null;
  notes?: string | null;
}

/* --- Wire shapes ---------------------------------------------------------- */

interface BackendDriver {
  code: string;
  severity: Severity;
  value: number | null;
}

interface BackendSighting {
  distance_km: number;
  direction: string;
  severity: Severity;
  observed_on: string;
  days_ago: number;
  crop_key: string | null;
  crop_name: string | null;
  place: string | null;
  area_affected_acres: number | null;
}

interface BackendNearby {
  pest_key: string;
  report_count: number;
  farmer_count: number;
  nearest_km: number;
  within_spread_range: boolean;
  high_severity_count: number;
  latest_observed_on: string;
  trend: Trend;
  districts: string[];
  sightings: BackendSighting[];
}

interface BackendAlert {
  pest_key: string;
  name: string;
  name_hi: string;
  kind: PestKind;
  risk_score: number;
  risk_level: RiskLevel;
  crops: string[];
  crop_keys: string[];
  drivers: BackendDriver[];
  nearby: BackendNearby | null;
  scouting: string;
  scouting_hi: string;
  symptoms: string[];
  symptoms_hi: string[];
  control: {
    organic: string[];
    organic_hi: string[];
    chemical: string[];
    chemical_hi: string[];
  };
  reported_by_me: boolean;
}

interface BackendReport {
  id: string;
  pest_key: string;
  pest_name: string | null;
  pest_name_hi: string | null;
  crop_key: string | null;
  crop_name: string | null;
  severity: Severity;
  status: ReportStatus;
  observed_on: string;
  area_affected_acres: number | null;
  village: string | null;
  district: string | null;
  state: string | null;
  notes: string | null;
  created_at: string;
}

interface BackendOptions {
  pests: {
    key: string;
    name: string;
    name_hi: string;
    kind: PestKind;
    crops: string[];
  }[];
  crops: { key: string; name: string }[];
  severities: string[];
  default_radius_km: number;
  max_radius_km: number;
}

interface BackendOverview {
  refreshed_at: string;
  next_refresh_at: string;
  refresh_interval_minutes: number;
  neighbourhood: {
    radius_km: number;
    latitude: number;
    longitude: number;
    location_label: string;
    farmers_in_range: number;
    reports_in_range: number;
    pests_in_range: number;
    districts_in_range: string[];
    nearest_report_km: number | null;
  };
  alerts: BackendAlert[];
  high_risk_count: number;
  my_reports: BackendReport[];
  options: BackendOptions;
  temperature_c: number | null;
  humidity_pct: number | null;
  rain_next_48h_mm: number | null;
  soil_moisture_pct: number | null;
  condition: string | null;
  season: string | null;
}

/* --- Mappers -------------------------------------------------------------- */

function mapSighting(s: BackendSighting): NearbySighting {
  return {
    distanceKm: Number(s.distance_km),
    direction: s.direction,
    severity: s.severity,
    observedOn: s.observed_on,
    daysAgo: s.days_ago,
    cropKey: s.crop_key,
    cropName: s.crop_name,
    place: s.place,
    areaAffectedAcres:
      s.area_affected_acres === null ? null : Number(s.area_affected_acres),
  };
}

function mapNearby(n: BackendNearby): NearbyOutbreak {
  return {
    pestKey: n.pest_key,
    reportCount: n.report_count,
    farmerCount: n.farmer_count,
    nearestKm: Number(n.nearest_km),
    withinSpreadRange: n.within_spread_range,
    highSeverityCount: n.high_severity_count,
    latestObservedOn: n.latest_observed_on,
    trend: n.trend,
    districts: n.districts ?? [],
    sightings: (n.sightings ?? []).map(mapSighting),
  };
}

function mapAlert(a: BackendAlert): PestAlert {
  return {
    pestKey: a.pest_key,
    name: a.name,
    nameHi: a.name_hi,
    kind: a.kind,
    riskScore: a.risk_score,
    riskLevel: a.risk_level,
    crops: a.crops ?? [],
    cropKeys: a.crop_keys ?? [],
    drivers: (a.drivers ?? []).map((d) => ({
      code: d.code,
      severity: d.severity,
      value: d.value === null ? null : Number(d.value),
    })),
    nearby: a.nearby ? mapNearby(a.nearby) : null,
    scouting: a.scouting ?? "",
    scoutingHi: a.scouting_hi ?? "",
    symptoms: a.symptoms ?? [],
    symptomsHi: a.symptoms_hi ?? [],
    control: {
      organic: a.control?.organic ?? [],
      organicHi: a.control?.organic_hi ?? [],
      chemical: a.control?.chemical ?? [],
      chemicalHi: a.control?.chemical_hi ?? [],
    },
    reportedByMe: a.reported_by_me,
  };
}

function mapReport(r: BackendReport): PestReport {
  return {
    id: r.id,
    pestKey: r.pest_key,
    pestName: r.pest_name,
    pestNameHi: r.pest_name_hi,
    cropKey: r.crop_key,
    cropName: r.crop_name,
    severity: r.severity,
    status: r.status,
    observedOn: r.observed_on,
    areaAffectedAcres:
      r.area_affected_acres === null ? null : Number(r.area_affected_acres),
    village: r.village,
    district: r.district,
    state: r.state,
    notes: r.notes,
    createdAt: r.created_at,
  };
}

function mapOptions(o: BackendOptions): PestOptions {
  return {
    pests: (o.pests ?? []).map((p) => ({
      key: p.key,
      name: p.name,
      nameHi: p.name_hi,
      kind: p.kind,
      crops: p.crops ?? [],
    })),
    crops: o.crops ?? [],
    severities: o.severities ?? [],
    defaultRadiusKm: Number(o.default_radius_km ?? 200),
    maxRadiusKm: Number(o.max_radius_km ?? 500),
  };
}

function mapOverview(b: BackendOverview): PestOverview {
  const n = b.neighbourhood;
  return {
    refreshedAt: b.refreshed_at,
    nextRefreshAt: b.next_refresh_at,
    refreshIntervalMinutes: Number(b.refresh_interval_minutes ?? 60),
    neighbourhood: {
      radiusKm: Number(n.radius_km),
      latitude: Number(n.latitude),
      longitude: Number(n.longitude),
      locationLabel: n.location_label,
      farmersInRange: n.farmers_in_range,
      reportsInRange: n.reports_in_range,
      pestsInRange: n.pests_in_range,
      districtsInRange: n.districts_in_range ?? [],
      nearestReportKm:
        n.nearest_report_km === null ? null : Number(n.nearest_report_km),
    },
    alerts: (b.alerts ?? []).map(mapAlert),
    highRiskCount: b.high_risk_count ?? 0,
    myReports: (b.my_reports ?? []).map(mapReport),
    options: mapOptions(b.options),
    temperatureC: b.temperature_c === null ? null : Number(b.temperature_c),
    humidityPct: b.humidity_pct === null ? null : Number(b.humidity_pct),
    rainNext48hMm:
      b.rain_next_48h_mm === null ? null : Number(b.rain_next_48h_mm),
    soilMoisturePct:
      b.soil_moisture_pct === null ? null : Number(b.soil_moisture_pct),
    condition: b.condition,
    season: b.season,
  };
}

/* --- Transport ------------------------------------------------------------ */

function parseError(data: unknown): string {
  const detail = (data as { detail?: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg as string;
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

/* --- Calls ---------------------------------------------------------------- */

/** Everything the pest-alerts screen needs on first load, in one round trip. */
export async function apiGetPestOverview(
  token: string,
  radiusKm = 200,
  limit = 12,
): Promise<PestOverview> {
  const body = await request<BackendOverview>(
    token,
    `/pest/overview?radius_km=${radiusKm}&limit=${limit}`,
    { method: "GET" },
  );
  return mapOverview(body);
}

/** Other farmers' active sightings around this farm, clustered per pest. */
export async function apiGetPestNearby(
  token: string,
  radiusKm = 200,
): Promise<NearbyOutbreak[]> {
  const body = await request<BackendNearby[]>(
    token,
    `/pest/nearby?radius_km=${radiusKm}`,
    { method: "GET" },
  );
  return (body ?? []).map(mapNearby);
}

export async function apiGetPestOptions(token: string): Promise<PestOptions> {
  const body = await request<BackendOptions>(token, "/pest/options", {
    method: "GET",
  });
  return mapOptions(body);
}

export async function apiListMyPestReports(
  token: string,
): Promise<PestReport[]> {
  const body = await request<BackendReport[]>(token, "/pest/reports", {
    method: "GET",
  });
  return (body ?? []).map(mapReport);
}

/** Report a sighting on your own field. Visible to farmers within the radius. */
export async function apiCreatePestReport(
  token: string,
  input: PestReportInput,
): Promise<PestReport> {
  const body = await request<BackendReport>(token, "/pest/reports", {
    method: "POST",
    body: JSON.stringify({
      pest_key: input.pestKey,
      crop_key: input.cropKey ?? null,
      severity: input.severity,
      observed_on: input.observedOn ?? null,
      area_affected_acres: input.areaAffectedAcres ?? null,
      notes: input.notes ?? null,
    }),
  });
  return mapReport(body);
}

/** Mark your report treated or resolved so neighbours' alerts stay accurate. */
export async function apiUpdatePestReport(
  token: string,
  id: string,
  patch: { status?: ReportStatus; severity?: Severity; notes?: string },
): Promise<PestReport> {
  const body = await request<BackendReport>(token, `/pest/reports/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return mapReport(body);
}

export async function apiDeletePestReport(
  token: string,
  id: string,
): Promise<void> {
  await request<void>(token, `/pest/reports/${id}`, { method: "DELETE" });
}
