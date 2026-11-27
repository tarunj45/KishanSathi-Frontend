"use client";

/**
 * Client for the FastAPI crop-calendar endpoints. Mirrors the conventions in
 * `expense-client.ts` / `irrigation-client.ts`: talks to
 * NEXT_PUBLIC_API_BASE_URL, maps snake_case backend fields to camelCase, and
 * attaches the bearer token on every call.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export type TaskCategory =
  | "sowing"
  | "nursery"
  | "fertilizer"
  | "irrigation"
  | "weeding"
  | "protection"
  | "harvest"
  | "other";
export type Priority = "high" | "medium" | "low";
export type TaskStatus = "done" | "overdue" | "today" | "upcoming" | "future";
export type StageKey =
  | "nursery"
  | "initial"
  | "development"
  | "mid"
  | "late"
  | "harvest";

export interface CropPlan {
  id: string;
  cropKey: string;
  cropName: string | null;
  label: string | null;
  sowingDate: string;
  areaAcres: number | null;
  season: string | null;
  notes: string | null;
  completedTasks: string[];
  isActive: boolean;
  createdAt: string;
}

export interface CropPlanInput {
  cropKey: string;
  label?: string | null;
  sowingDate: string;
  areaAcres?: number | null;
  season?: string | null;
  notes?: string | null;
  isActive?: boolean;
}

export interface CalendarStage {
  key: StageKey;
  name: string;
  startDate: string;
  endDate: string;
  dayFrom: number;
  dayTo: number;
  isCurrent: boolean;
}

export interface CalendarTask {
  id: string;
  title: string;
  detail: string;
  category: TaskCategory;
  priority: Priority;
  dueDate: string;
  windowDays: number;
  dayAfterSowing: number;
  stage: StageKey;
  status: TaskStatus;
  done: boolean;
}

export interface CalendarMonth {
  month: string;
  label: string;
  taskIds: string[];
  taskCount: number;
  doneCount: number;
}

export interface PlanProgress {
  daysAfterSowing: number;
  durationDays: number;
  seasonProgressPct: number;
  currentStage: StageKey;
  daysToHarvest: number;
  totalTasks: number;
  doneTasks: number;
  overdueTasks: number;
  nextTaskId: string | null;
}

export interface CropCalendarPlan {
  plan: CropPlan;
  harvestDate: string;
  progress: PlanProgress;
  stages: CalendarStage[];
  tasks: CalendarTask[];
  months: CalendarMonth[];
  tips: string[];
}

export interface AgendaItem {
  planId: string;
  cropKey: string;
  cropName: string;
  planLabel: string | null;
  task: CalendarTask;
}

export interface CropOption {
  key: string;
  name: string;
  category: string;
  durationDays: number;
  waterNeed: string;
  seasons: string[];
}

export interface CalendarOptions {
  crops: CropOption[];
  categories: Record<string, string>;
  seasons: Record<string, string>;
  currentSeason: string;
}

export interface CalendarOverview {
  plans: CropCalendarPlan[];
  agenda: AgendaItem[];
  overdue: AgendaItem[];
  activePlanCount: number;
  totalTasks: number;
  doneTasks: number;
  options: CalendarOptions;
}

/* --- Backend (snake_case) shapes ----------------------------------------- */

interface BackendPlan {
  id: string;
  crop_key: string;
  crop_name: string | null;
  label: string | null;
  sowing_date: string;
  area_acres: number | null;
  season: string | null;
  notes: string | null;
  completed_tasks: string[];
  is_active: boolean;
  created_at: string;
}

interface BackendStage {
  key: StageKey;
  name: string;
  start_date: string;
  end_date: string;
  day_from: number;
  day_to: number;
  is_current: boolean;
}

interface BackendTask {
  id: string;
  title: string;
  detail: string;
  category: TaskCategory;
  priority: Priority;
  due_date: string;
  window_days: number;
  day_after_sowing: number;
  stage: StageKey;
  status: TaskStatus;
  done: boolean;
}

interface BackendMonth {
  month: string;
  label: string;
  task_ids: string[];
  task_count: number;
  done_count: number;
}

interface BackendProgress {
  days_after_sowing: number;
  duration_days: number;
  season_progress_pct: number;
  current_stage: StageKey;
  days_to_harvest: number;
  total_tasks: number;
  done_tasks: number;
  overdue_tasks: number;
  next_task_id: string | null;
}

interface BackendCalendarPlan {
  plan: BackendPlan;
  harvest_date: string;
  progress: BackendProgress;
  stages: BackendStage[];
  tasks: BackendTask[];
  months: BackendMonth[];
  tips: string[];
}

interface BackendAgendaItem {
  plan_id: string;
  crop_key: string;
  crop_name: string;
  plan_label: string | null;
  task: BackendTask;
}

interface BackendOptions {
  crops: {
    key: string;
    name: string;
    category: string;
    duration_days: number;
    water_need: string;
    seasons: string[];
  }[];
  categories: Record<string, string>;
  seasons: Record<string, string>;
  current_season: string;
}

interface BackendOverview {
  plans: BackendCalendarPlan[];
  agenda: BackendAgendaItem[];
  overdue: BackendAgendaItem[];
  active_plan_count: number;
  total_tasks: number;
  done_tasks: number;
  options: BackendOptions;
}

/* --- Mappers -------------------------------------------------------------- */

function mapPlan(p: BackendPlan): CropPlan {
  return {
    id: p.id,
    cropKey: p.crop_key,
    cropName: p.crop_name,
    label: p.label,
    sowingDate: p.sowing_date,
    areaAcres: p.area_acres === null ? null : Number(p.area_acres),
    season: p.season,
    notes: p.notes,
    completedTasks: p.completed_tasks ?? [],
    isActive: p.is_active,
    createdAt: p.created_at,
  };
}

function mapStage(s: BackendStage): CalendarStage {
  return {
    key: s.key,
    name: s.name,
    startDate: s.start_date,
    endDate: s.end_date,
    dayFrom: s.day_from,
    dayTo: s.day_to,
    isCurrent: s.is_current,
  };
}

function mapTask(t: BackendTask): CalendarTask {
  return {
    id: t.id,
    title: t.title,
    detail: t.detail,
    category: t.category,
    priority: t.priority,
    dueDate: t.due_date,
    windowDays: t.window_days,
    dayAfterSowing: t.day_after_sowing,
    stage: t.stage,
    status: t.status,
    done: t.done,
  };
}

function mapMonth(m: BackendMonth): CalendarMonth {
  return {
    month: m.month,
    label: m.label,
    taskIds: m.task_ids ?? [],
    taskCount: m.task_count,
    doneCount: m.done_count,
  };
}

function mapProgress(p: BackendProgress): PlanProgress {
  return {
    daysAfterSowing: p.days_after_sowing,
    durationDays: p.duration_days,
    seasonProgressPct: p.season_progress_pct,
    currentStage: p.current_stage,
    daysToHarvest: p.days_to_harvest,
    totalTasks: p.total_tasks,
    doneTasks: p.done_tasks,
    overdueTasks: p.overdue_tasks,
    nextTaskId: p.next_task_id,
  };
}

function mapCalendarPlan(c: BackendCalendarPlan): CropCalendarPlan {
  return {
    plan: mapPlan(c.plan),
    harvestDate: c.harvest_date,
    progress: mapProgress(c.progress),
    stages: (c.stages ?? []).map(mapStage),
    tasks: (c.tasks ?? []).map(mapTask),
    months: (c.months ?? []).map(mapMonth),
    tips: c.tips ?? [],
  };
}

function mapAgenda(a: BackendAgendaItem): AgendaItem {
  return {
    planId: a.plan_id,
    cropKey: a.crop_key,
    cropName: a.crop_name,
    planLabel: a.plan_label,
    task: mapTask(a.task),
  };
}

function mapOptions(o: BackendOptions): CalendarOptions {
  return {
    crops: (o.crops ?? []).map((c) => ({
      key: c.key,
      name: c.name,
      category: c.category,
      durationDays: c.duration_days,
      waterNeed: c.water_need,
      seasons: c.seasons ?? [],
    })),
    categories: o.categories ?? {},
    seasons: o.seasons ?? {},
    currentSeason: o.current_season,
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

function toPlanPayload(input: CropPlanInput) {
  return {
    crop_key: input.cropKey,
    label: input.label ?? null,
    sowing_date: input.sowingDate,
    area_acres: input.areaAcres ?? null,
    season: input.season ?? null,
    notes: input.notes ?? null,
    is_active: input.isActive ?? true,
  };
}

/* --- Calls ---------------------------------------------------------------- */

/** Everything the calendar screen needs on first load, in one round trip. */
export async function apiGetCalendarOverview(
  token: string,
  activeOnly = true,
): Promise<CalendarOverview> {
  const body = await request<BackendOverview>(
    token,
    `/crop-calendar/overview?active_only=${activeOnly}`,
    { method: "GET" },
  );
  return {
    plans: (body.plans ?? []).map(mapCalendarPlan),
    agenda: (body.agenda ?? []).map(mapAgenda),
    overdue: (body.overdue ?? []).map(mapAgenda),
    activePlanCount: body.active_plan_count,
    totalTasks: body.total_tasks,
    doneTasks: body.done_tasks,
    options: mapOptions(body.options),
  };
}

export async function apiGetCalendarOptions(
  token: string,
): Promise<CalendarOptions> {
  const body = await request<BackendOptions>(token, "/crop-calendar/options", {
    method: "GET",
  });
  return mapOptions(body);
}

/** Plant a crop and get its full calendar back. */
export async function apiCreateCropPlan(
  token: string,
  input: CropPlanInput,
): Promise<CropCalendarPlan> {
  const body = await request<BackendCalendarPlan>(token, "/crop-calendar/plans", {
    method: "POST",
    body: JSON.stringify(toPlanPayload(input)),
  });
  return mapCalendarPlan(body);
}

export async function apiGetCropPlan(
  token: string,
  planId: string,
): Promise<CropCalendarPlan> {
  const body = await request<BackendCalendarPlan>(
    token,
    `/crop-calendar/plans/${planId}`,
    { method: "GET" },
  );
  return mapCalendarPlan(body);
}

export async function apiUpdateCropPlan(
  token: string,
  planId: string,
  input: CropPlanInput,
): Promise<CropCalendarPlan> {
  const body = await request<BackendCalendarPlan>(
    token,
    `/crop-calendar/plans/${planId}`,
    { method: "PUT", body: JSON.stringify(toPlanPayload(input)) },
  );
  return mapCalendarPlan(body);
}

export async function apiDeleteCropPlan(
  token: string,
  planId: string,
): Promise<void> {
  await request<void>(token, `/crop-calendar/plans/${planId}`, {
    method: "DELETE",
  });
}

/** Tick a generated task done / undone; returns the updated calendar. */
export async function apiToggleCalendarTask(
  token: string,
  planId: string,
  taskId: string,
  done: boolean,
): Promise<CropCalendarPlan> {
  const body = await request<BackendCalendarPlan>(
    token,
    `/crop-calendar/plans/${planId}/tasks`,
    { method: "POST", body: JSON.stringify({ task_id: taskId, done }) },
  );
  return mapCalendarPlan(body);
}
