"use client";

/**
 * Client for the FastAPI Soil Health Analyzer endpoints (`/soil/*`). Mirrors
 * the conventions in `expense-client.ts`: talks to NEXT_PUBLIC_API_BASE_URL,
 * maps snake_case backend fields to camelCase, and attaches the bearer token.
 *
 * The analysis payload is deeply nested (parameters, fertilizer options,
 * schedule...), so responses are converted with a small recursive key mapper
 * instead of hand-written per-field mappers.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

// --- Types -----------------------------------------------------------------

export type Rating = "low" | "medium" | "high" | string;
export type ParamStatus = "good" | "warning" | "poor";

export interface SoilValuesInput {
  areaAcres: number;
  plannedCrop: string | null;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  ec: number;
  organicCarbon: number;
  sulphur?: number | null;
  zinc?: number | null;
  iron?: number | null;
  manganese?: number | null;
  copper?: number | null;
  boron?: number | null;
}

export interface SoilTestInput extends SoilValuesInput {
  fieldName: string;
  sampleDate?: string | null;
  labName?: string | null;
  notes?: string | null;
}

export interface SoilTest extends SoilValuesInput {
  id: string;
  fieldName: string;
  sampleDate: string;
  labName: string | null;
  notes: string | null;
  score: number;
  grade: string;
  createdAt: string;
  updatedAt: string;
}

export interface ParameterRating {
  key: string;
  group: "primary" | "secondary" | "micro";
  label: string;
  labelHi: string;
  value: number;
  unit: string;
  rating: Rating;
  ratingLabel: string;
  ratingLabelHi: string;
  status: ParamStatus;
  score: number;
  lowMax: number | null;
  highMin: number | null;
  scaleMax: number;
  explain: string;
  explainHi: string;
  advice: string;
  adviceHi: string;
}

export interface NutrientDose {
  n: number;
  p: number;
  k: number;
}

export interface ProductLine {
  product: string;
  productName: string;
  productNameHi: string;
  grade: string;
  kgPerAcre: number;
  totalKg: number;
  bagKg: number;
  bags: number;
  pricePerBag: number;
  cost: number;
}

export interface FertilizerOption {
  key: string;
  title: string;
  titleHi: string;
  products: ProductLine[];
  totalCost: number;
  costPerAcre: number;
  note: string;
  noteHi: string;
}

export interface ScheduleStep {
  stage: string;
  stageHi: string;
  timing: string;
  timingHi: string;
  daysAfterSowing: number;
  n: number;
  p: number;
  k: number;
  products: {
    product: string;
    productName: string;
    productNameHi: string;
    kg: number;
  }[];
}

export interface FertilizerPlan {
  crop: string;
  cropName: string;
  cropNameHi: string;
  areaAcres: number;
  areaHa: number;
  recommendedPerHa: NutrientDose;
  adjustedPerHa: NutrientDose;
  totalForArea: NutrientDose;
  adjustments: Record<string, string>;
  options: FertilizerOption[];
  schedule: ScheduleStep[];
  cropNote: string;
  cropNoteHi: string;
  priceNote: string;
  priceNoteHi: string;
}

export interface Amendment {
  key: string;
  priority: "high" | "medium" | "low";
  title: string;
  titleHi: string;
  detail: string;
  detailHi: string;
  quantity: string;
  quantityHi: string;
}

export interface SuitableCrop {
  key: string;
  name: string;
  nameHi: string;
  season: string;
  fit: "excellent" | "good";
  reason: string;
  reasonHi: string;
}

export interface SoilAnalysis {
  score: number;
  grade: string;
  gradeLabel: string;
  gradeLabelHi: string;
  summary: string;
  summaryHi: string;
  parameters: ParameterRating[];
  deficiencies: string[];
  fertilizerPlan: FertilizerPlan | null;
  amendments: Amendment[];
  suitableCrops: SuitableCrop[];
  disclaimer: string;
  disclaimerHi: string;
}

export interface SoilReport {
  test: SoilTest;
  analysis: SoilAnalysis;
}

export interface SoilCrop {
  key: string;
  name: string;
  nameHi: string;
  season: string;
  n: number;
  p: number;
  k: number;
  phMin: number;
  phMax: number;
  legume: boolean;
}

export interface SoilCropsResponse {
  crops: SoilCrop[];
  example: Record<string, string | number>;
}

export interface TrendPoint {
  testId: string;
  sampleDate: string;
  fieldName: string;
  score: number;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  ec: number;
  organicCarbon: number;
  zinc: number | null;
  sulphur: number | null;
}

export interface ParameterChange {
  key: string;
  label: string;
  labelHi: string;
  unit: string;
  first: number;
  latest: number;
  change: number;
  changePct: number | null;
  direction: "improved" | "declined" | "stable";
}

export interface SoilTrend {
  fieldName: string | null;
  testCount: number;
  points: TrendPoint[];
  changes: ParameterChange[];
  fields: string[];
}

// --- Helpers ---------------------------------------------------------------

function toCamelKey(key: string): string {
  return key.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());
}

function toSnakeKey(key: string): string {
  return key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
}

/** Recursively converts object keys from snake_case to camelCase. */
function camelize<T>(value: unknown): T {
  if (Array.isArray(value)) return value.map((v) => camelize(v)) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[toCamelKey(k)] = camelize(v);
    }
    return out as T;
  }
  return value as T;
}

function snakeize(input: object): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    out[toSnakeKey(k)] = v === undefined ? null : v;
  }
  return out;
}

function parseError(data: unknown): string {
  const detail = (data as { detail?: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) {
    const msg = String(detail[0].msg).replace(/^Value error, /, "");
    const loc = Array.isArray(detail[0].loc) ? detail[0].loc.at(-1) : null;
    return loc && typeof loc === "string" ? `${loc}: ${msg}` : msg;
  }
  return "Something went wrong. Please try again.";
}

async function request<T>(
  token: string | null,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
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
  return camelize<T>(data);
}

// --- API -------------------------------------------------------------------

/** Supported crops + demo example values. */
export function apiGetSoilCrops(): Promise<SoilCropsResponse> {
  return request<SoilCropsResponse>(null, "/soil/crops", { method: "GET" });
}

/** Stateless analysis preview (nothing is saved). */
export function apiAnalyzeSoil(
  token: string,
  input: SoilValuesInput,
): Promise<SoilAnalysis> {
  return request<SoilAnalysis>(token, "/soil/analyze", {
    method: "POST",
    body: JSON.stringify(snakeize(input)),
  });
}

/** Saved soil tests, newest sample first. */
export function apiListSoilTests(token: string): Promise<SoilTest[]> {
  return request<SoilTest[]>(token, "/soil/tests?limit=100", { method: "GET" });
}

/** Save a new soil test; returns it with its full analysis. */
export function apiCreateSoilTest(
  token: string,
  input: SoilTestInput,
): Promise<SoilReport> {
  return request<SoilReport>(token, "/soil/tests", {
    method: "POST",
    body: JSON.stringify(snakeize(input)),
  });
}

/** Update a saved soil test; the score is recomputed. */
export function apiUpdateSoilTest(
  token: string,
  id: string,
  input: SoilTestInput,
): Promise<SoilReport> {
  return request<SoilReport>(token, `/soil/tests/${id}`, {
    method: "PUT",
    body: JSON.stringify(snakeize(input)),
  });
}

/** Delete a saved soil test. */
export async function apiDeleteSoilTest(token: string, id: string): Promise<void> {
  await request<void>(token, `/soil/tests/${id}`, { method: "DELETE" });
}

/** Full analysis report for a saved test. */
export function apiGetSoilReport(token: string, id: string): Promise<SoilReport> {
  return request<SoilReport>(token, `/soil/tests/${id}/report`, {
    method: "GET",
  });
}

/** Parameter trend across saved tests (optionally for one field). */
export function apiGetSoilTrend(
  token: string,
  fieldName?: string | null,
): Promise<SoilTrend> {
  const qs = fieldName ? `?field_name=${encodeURIComponent(fieldName)}` : "";
  return request<SoilTrend>(token, `/soil/trend${qs}`, { method: "GET" });
}
