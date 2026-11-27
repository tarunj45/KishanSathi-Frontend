"use client";

/**
 * Client for the FastAPI irrigation-planning endpoints. Mirrors the conventions
 * in `expense-client.ts`: talks to NEXT_PUBLIC_API_BASE_URL, maps snake_case
 * backend fields to camelCase, and attaches the bearer token on every call.
 *
 * Advisories and per-day reasons arrive as stable *codes* (not sentences) so
 * the planner can render them in Hindi or English.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export type DayAction = "irrigate" | "hold_rain" | "monitor" | "no_action";
export type Severity = "high" | "medium" | "low";
export type StageKey = "initial" | "development" | "mid" | "late";
export type MethodKey = "flood" | "basin" | "furrow" | "sprinkler" | "drip";
export type WaterNeed = "low" | "medium" | "high";

export interface Advisory {
  code: string;
  severity: Severity;
  value: number | null;
}

export interface CropStageInfo {
  key: StageKey;
  dayFrom: number;
  dayTo: number;
  kc: number;
  rootDepthCm: number;
  isCurrent: boolean;
}

export interface ScheduleDay {
  date: string;
  day: string;
  dayIndex: number;
  projected: boolean;
  tempMax: number | null;
  tempMin: number | null;
  etoMm: number;
  cropWaterMm: number;
  rainMm: number;
  effectiveRainMm: number;
  rainChance: number;
  soilMoisturePct: number;
  depletionMm: number;
  action: DayAction;
  netMm: number;
  waterMm: number;
  liters: number;
  pumpHours: number;
  reasons: string[];
}

export interface WaterBudget {
  days: number;
  cropWaterMm: number;
  rainMm: number;
  effectiveRainMm: number;
  irrigationMm: number;
  irrigationLiters: number;
  pumpHours: number;
  eventCount: number;
  efficiency: number;
  litersSavedVsFlood: number;
}

export interface NextIrrigation {
  date: string;
  day: string;
  dayIndex: number;
  daysFromNow: number;
  netMm: number;
  waterMm: number;
  liters: number;
  pumpHours: number;
  reasons: string[];
}

export interface CropWaterInfo {
  key: string;
  name: string;
  waterNeed: WaterNeed;
  durationDays: number;
  seasonWaterMmMin: number;
  seasonWaterMmMax: number;
  tips: string[];
}

export interface MethodInfo {
  key: string;
  efficiency: number;
}

export interface SoilInfo {
  key: string;
  awcMmPerM: number;
  tawMm: number;
  rawMm: number;
  depletionFraction: number;
}

export interface CurrentConditions {
  soilMoisturePct: number | null;
  temperature: number | null;
  humidity: number | null;
  windSpeed: number | null;
  condition: string | null;
  rainNext48h: number;
}

export interface IrrigationSchedule {
  planId: string | null;
  label: string | null;
  location: string;
  latitude: number;
  longitude: number;
  generatedAt: string;
  crop: CropWaterInfo;
  areaAcres: number;
  method: MethodInfo;
  soil: SoilInfo;
  pumpLph: number;
  sowingDate: string;
  harvestDate: string;
  daysAfterSowing: number;
  seasonProgressPct: number;
  currentStage: StageKey;
  stages: CropStageInfo[];
  current: CurrentConditions;
  nextIrrigation: NextIrrigation | null;
  lastIrrigatedOn: string | null;
  daysSinceLast: number | null;
  days: ScheduleDay[];
  budget: WaterBudget;
  advisories: Advisory[];
}

export interface IrrigationPlan {
  id: string;
  label: string | null;
  cropKey: string;
  cropName: string | null;
  areaAcres: number;
  sowingDate: string;
  method: string;
  soilType: string | null;
  pumpLph: number | null;
  notes: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface IrrigationPlanInput {
  label?: string | null;
  cropKey: string;
  areaAcres: number;
  sowingDate: string;
  method: string;
  soilType?: string | null;
  pumpLph?: number | null;
  notes?: string | null;
  isActive?: boolean;
}

export interface IrrigationEvent {
  id: string;
  planId: string | null;
  irrigatedOn: string;
  waterMm: number | null;
  hours: number | null;
  liters: number | null;
  method: string | null;
  note: string | null;
  createdAt: string;
}

export interface IrrigationEventInput {
  planId?: string | null;
  irrigatedOn?: string | null;
  waterMm?: number | null;
  hours?: number | null;
  method?: string | null;
  note?: string | null;
}

export interface CropOption {
  key: string;
  name: string;
  category: string;
  waterNeed: WaterNeed;
  durationDays: number;
}

export interface IrrigationOptions {
  crops: CropOption[];
  soils: string[];
  methods: MethodInfo[];
  defaultPumpLph: number;
}

export interface ScheduleRequest {
  cropKey?: string | null;
  areaAcres?: number | null;
  sowingDate?: string | null;
  method?: string | null;
  soilType?: string | null;
  pumpLph?: number | null;
  horizonDays?: number;
}

export interface IrrigationOverview {
  schedule: IrrigationSchedule | null;
  plans: IrrigationPlan[];
  recentEvents: IrrigationEvent[];
  litersThisMonth: number;
  hoursThisMonth: number;
  eventsThisMonth: number;
  options: IrrigationOptions;
}

/* --- Backend (snake_case) shapes ----------------------------------------- */

interface BackendAdvisory {
  code: string;
  severity: Severity;
  value: number | null;
}

interface BackendStage {
  key: StageKey;
  day_from: number;
  day_to: number;
  kc: number;
  root_depth_cm: number;
  is_current: boolean;
}

interface BackendDay {
  date: string;
  day: string;
  day_index: number;
  projected: boolean;
  temp_max: number | null;
  temp_min: number | null;
  eto_mm: number;
  crop_water_mm: number;
  rain_mm: number;
  effective_rain_mm: number;
  rain_chance: number;
  soil_moisture_pct: number;
  depletion_mm: number;
  action: DayAction;
  net_mm: number;
  water_mm: number;
  liters: number;
  pump_hours: number;
  reasons: string[];
}

interface BackendSchedule {
  plan_id: string | null;
  label: string | null;
  location: string;
  latitude: number;
  longitude: number;
  generated_at: string;
  crop: {
    key: string;
    name: string;
    water_need: WaterNeed;
    duration_days: number;
    season_water_mm_min: number;
    season_water_mm_max: number;
    tips: string[];
  };
  area_acres: number;
  method: { key: string; efficiency: number };
  soil: {
    key: string;
    awc_mm_per_m: number;
    taw_mm: number;
    raw_mm: number;
    depletion_fraction: number;
  };
  pump_lph: number;
  sowing_date: string;
  harvest_date: string;
  days_after_sowing: number;
  season_progress_pct: number;
  current_stage: StageKey;
  stages: BackendStage[];
  current: {
    soil_moisture_pct: number | null;
    temperature: number | null;
    humidity: number | null;
    wind_speed: number | null;
    condition: string | null;
    rain_next_48h: number;
  };
  next_irrigation: {
    date: string;
    day: string;
    day_index: number;
    days_from_now: number;
    net_mm: number;
    water_mm: number;
    liters: number;
    pump_hours: number;
    reasons: string[];
  } | null;
  last_irrigated_on: string | null;
  days_since_last: number | null;
  days: BackendDay[];
  budget: {
    days: number;
    crop_water_mm: number;
    rain_mm: number;
    effective_rain_mm: number;
    irrigation_mm: number;
    irrigation_liters: number;
    pump_hours: number;
    event_count: number;
    efficiency: number;
    liters_saved_vs_flood: number;
  };
  advisories: BackendAdvisory[];
}

interface BackendPlan {
  id: string;
  label: string | null;
  crop_key: string;
  crop_name: string | null;
  area_acres: number;
  sowing_date: string;
  method: string;
  soil_type: string | null;
  pump_lph: number | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
}

interface BackendEvent {
  id: string;
  plan_id: string | null;
  irrigated_on: string;
  water_mm: number | null;
  hours: number | null;
  liters: number | null;
  method: string | null;
  note: string | null;
  created_at: string;
}

interface BackendOptions {
  crops: {
    key: string;
    name: string;
    category: string;
    water_need: WaterNeed;
    duration_days: number;
  }[];
  soils: string[];
  methods: { key: string; efficiency: number }[];
  default_pump_lph: number;
}

interface BackendOverview {
  schedule: BackendSchedule | null;
  plans: BackendPlan[];
  recent_events: BackendEvent[];
  liters_this_month: number;
  hours_this_month: number;
  events_this_month: number;
  options: BackendOptions;
}

/* --- Mappers -------------------------------------------------------------- */

function mapSchedule(s: BackendSchedule): IrrigationSchedule {
  return {
    planId: s.plan_id,
    label: s.label,
    location: s.location,
    latitude: s.latitude,
    longitude: s.longitude,
    generatedAt: s.generated_at,
    crop: {
      key: s.crop.key,
      name: s.crop.name,
      waterNeed: s.crop.water_need,
      durationDays: s.crop.duration_days,
      seasonWaterMmMin: Number(s.crop.season_water_mm_min),
      seasonWaterMmMax: Number(s.crop.season_water_mm_max),
      tips: s.crop.tips ?? [],
    },
    areaAcres: Number(s.area_acres),
    method: { key: s.method.key, efficiency: Number(s.method.efficiency) },
    soil: {
      key: s.soil.key,
      awcMmPerM: Number(s.soil.awc_mm_per_m),
      tawMm: Number(s.soil.taw_mm),
      rawMm: Number(s.soil.raw_mm),
      depletionFraction: Number(s.soil.depletion_fraction),
    },
    pumpLph: Number(s.pump_lph),
    sowingDate: s.sowing_date,
    harvestDate: s.harvest_date,
    daysAfterSowing: s.days_after_sowing,
    seasonProgressPct: s.season_progress_pct,
    currentStage: s.current_stage,
    stages: (s.stages ?? []).map((st) => ({
      key: st.key,
      dayFrom: st.day_from,
      dayTo: st.day_to,
      kc: Number(st.kc),
      rootDepthCm: st.root_depth_cm,
      isCurrent: st.is_current,
    })),
    current: {
      soilMoisturePct: s.current.soil_moisture_pct,
      temperature: s.current.temperature,
      humidity: s.current.humidity,
      windSpeed: s.current.wind_speed,
      condition: s.current.condition,
      rainNext48h: Number(s.current.rain_next_48h ?? 0),
    },
    nextIrrigation: s.next_irrigation
      ? {
          date: s.next_irrigation.date,
          day: s.next_irrigation.day,
          dayIndex: s.next_irrigation.day_index,
          daysFromNow: s.next_irrigation.days_from_now,
          netMm: Number(s.next_irrigation.net_mm),
          waterMm: Number(s.next_irrigation.water_mm),
          liters: Number(s.next_irrigation.liters),
          pumpHours: Number(s.next_irrigation.pump_hours),
          reasons: s.next_irrigation.reasons ?? [],
        }
      : null,
    lastIrrigatedOn: s.last_irrigated_on,
    daysSinceLast: s.days_since_last,
    days: (s.days ?? []).map((d) => ({
      date: d.date,
      day: d.day,
      dayIndex: d.day_index,
      projected: d.projected,
      tempMax: d.temp_max,
      tempMin: d.temp_min,
      etoMm: Number(d.eto_mm),
      cropWaterMm: Number(d.crop_water_mm),
      rainMm: Number(d.rain_mm),
      effectiveRainMm: Number(d.effective_rain_mm),
      rainChance: d.rain_chance ?? 0,
      soilMoisturePct: d.soil_moisture_pct,
      depletionMm: Number(d.depletion_mm),
      action: d.action,
      netMm: Number(d.net_mm),
      waterMm: Number(d.water_mm),
      liters: Number(d.liters),
      pumpHours: Number(d.pump_hours),
      reasons: d.reasons ?? [],
    })),
    budget: {
      days: s.budget.days,
      cropWaterMm: Number(s.budget.crop_water_mm),
      rainMm: Number(s.budget.rain_mm),
      effectiveRainMm: Number(s.budget.effective_rain_mm),
      irrigationMm: Number(s.budget.irrigation_mm),
      irrigationLiters: Number(s.budget.irrigation_liters),
      pumpHours: Number(s.budget.pump_hours),
      eventCount: s.budget.event_count,
      efficiency: Number(s.budget.efficiency),
      litersSavedVsFlood: Number(s.budget.liters_saved_vs_flood),
    },
    advisories: (s.advisories ?? []).map((a) => ({
      code: a.code,
      severity: a.severity,
      value: a.value === null ? null : Number(a.value),
    })),
  };
}

function mapPlan(p: BackendPlan): IrrigationPlan {
  return {
    id: p.id,
    label: p.label,
    cropKey: p.crop_key,
    cropName: p.crop_name,
    areaAcres: Number(p.area_acres),
    sowingDate: p.sowing_date,
    method: p.method,
    soilType: p.soil_type,
    pumpLph: p.pump_lph === null ? null : Number(p.pump_lph),
    notes: p.notes,
    isActive: p.is_active,
    createdAt: p.created_at,
  };
}

function mapEvent(e: BackendEvent): IrrigationEvent {
  return {
    id: e.id,
    planId: e.plan_id,
    irrigatedOn: e.irrigated_on,
    waterMm: e.water_mm === null ? null : Number(e.water_mm),
    hours: e.hours === null ? null : Number(e.hours),
    liters: e.liters === null ? null : Number(e.liters),
    method: e.method,
    note: e.note,
    createdAt: e.created_at,
  };
}

function mapOptions(o: BackendOptions): IrrigationOptions {
  return {
    crops: (o.crops ?? []).map((c) => ({
      key: c.key,
      name: c.name,
      category: c.category,
      waterNeed: c.water_need,
      durationDays: c.duration_days,
    })),
    soils: o.soils ?? [],
    methods: (o.methods ?? []).map((m) => ({
      key: m.key,
      efficiency: Number(m.efficiency),
    })),
    defaultPumpLph: Number(o.default_pump_lph),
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

function toPlanPayload(input: IrrigationPlanInput) {
  return {
    label: input.label ?? null,
    crop_key: input.cropKey,
    area_acres: input.areaAcres,
    sowing_date: input.sowingDate,
    method: input.method,
    soil_type: input.soilType ?? null,
    pump_lph: input.pumpLph ?? null,
    notes: input.notes ?? null,
    is_active: input.isActive ?? true,
  };
}

/* --- Calls ---------------------------------------------------------------- */

/** Everything the planner screen needs on first load, in one round trip. */
export async function apiGetIrrigationOverview(
  token: string,
  horizonDays = 14,
): Promise<IrrigationOverview> {
  const body = await request<BackendOverview>(
    token,
    `/irrigation/overview?horizon_days=${horizonDays}`,
    { method: "GET" },
  );
  return {
    schedule: body.schedule ? mapSchedule(body.schedule) : null,
    plans: (body.plans ?? []).map(mapPlan),
    recentEvents: (body.recent_events ?? []).map(mapEvent),
    litersThisMonth: Number(body.liters_this_month ?? 0),
    hoursThisMonth: Number(body.hours_this_month ?? 0),
    eventsThisMonth: body.events_this_month ?? 0,
    options: mapOptions(body.options),
  };
}

/** Month-to-date water use. Cheap — no weather round-trip behind it. */
export async function apiGetIrrigationUsage(
  token: string,
): Promise<{ liters: number; hours: number; count: number }> {
  const body = await request<{
    liters_this_month: number;
    hours_this_month: number;
    events_this_month: number;
  }>(token, "/irrigation/usage", { method: "GET" });
  return {
    liters: Number(body.liters_this_month ?? 0),
    hours: Number(body.hours_this_month ?? 0),
    count: body.events_this_month ?? 0,
  };
}

/** Recompute the water balance for a set of inputs (nothing is saved). */
export async function apiComputeSchedule(
  token: string,
  input: ScheduleRequest,
): Promise<IrrigationSchedule> {
  const body = await request<BackendSchedule>(token, "/irrigation/schedule", {
    method: "POST",
    body: JSON.stringify({
      crop_key: input.cropKey ?? null,
      area_acres: input.areaAcres ?? null,
      sowing_date: input.sowingDate ?? null,
      method: input.method ?? null,
      soil_type: input.soilType ?? null,
      pump_lph: input.pumpLph ?? null,
      horizon_days: input.horizonDays ?? 14,
    }),
  });
  return mapSchedule(body);
}

/** Live schedule for one saved plot. */
export async function apiGetPlanSchedule(
  token: string,
  planId: string,
  horizonDays = 14,
): Promise<IrrigationSchedule> {
  const body = await request<BackendSchedule>(
    token,
    `/irrigation/plans/${planId}/schedule?horizon_days=${horizonDays}`,
    { method: "GET" },
  );
  return mapSchedule(body);
}

export async function apiListIrrigationPlans(
  token: string,
): Promise<IrrigationPlan[]> {
  const body = await request<BackendPlan[]>(token, "/irrigation/plans", {
    method: "GET",
  });
  return (body ?? []).map(mapPlan);
}

export async function apiCreateIrrigationPlan(
  token: string,
  input: IrrigationPlanInput,
): Promise<IrrigationPlan> {
  const body = await request<BackendPlan>(token, "/irrigation/plans", {
    method: "POST",
    body: JSON.stringify(toPlanPayload(input)),
  });
  return mapPlan(body);
}

export async function apiUpdateIrrigationPlan(
  token: string,
  id: string,
  input: IrrigationPlanInput,
): Promise<IrrigationPlan> {
  const body = await request<BackendPlan>(token, `/irrigation/plans/${id}`, {
    method: "PUT",
    body: JSON.stringify(toPlanPayload(input)),
  });
  return mapPlan(body);
}

export async function apiDeleteIrrigationPlan(
  token: string,
  id: string,
): Promise<void> {
  await request<void>(token, `/irrigation/plans/${id}`, { method: "DELETE" });
}

export async function apiListIrrigationEvents(
  token: string,
  opts: { planId?: string; limit?: number } = {},
): Promise<IrrigationEvent[]> {
  const qs = new URLSearchParams();
  if (opts.planId) qs.set("plan_id", opts.planId);
  if (opts.limit) qs.set("limit", String(opts.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const body = await request<BackendEvent[]>(
    token,
    `/irrigation/events${suffix}`,
    { method: "GET" },
  );
  return (body ?? []).map(mapEvent);
}

/** Log a watering the farmer actually did. */
export async function apiLogIrrigation(
  token: string,
  input: IrrigationEventInput,
): Promise<IrrigationEvent> {
  const body = await request<BackendEvent>(token, "/irrigation/events", {
    method: "POST",
    body: JSON.stringify({
      plan_id: input.planId ?? null,
      irrigated_on: input.irrigatedOn ?? null,
      water_mm: input.waterMm ?? null,
      hours: input.hours ?? null,
      method: input.method ?? null,
      note: input.note ?? null,
    }),
  });
  return mapEvent(body);
}

export async function apiDeleteIrrigationEvent(
  token: string,
  id: string,
): Promise<void> {
  await request<void>(token, `/irrigation/events/${id}`, { method: "DELETE" });
}
