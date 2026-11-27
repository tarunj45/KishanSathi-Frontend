"use client";

/**
 * Client for the disease scan history & treatment tracker endpoints
 * (`/disease/history`, `/disease/stats`). Mirrors `expense-client.ts`:
 * NEXT_PUBLIC_API_BASE_URL, snake_case -> camelCase mapping, bearer token.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export type ScanStatus = "open" | "treating" | "recovered" | "worse";

export const SCAN_STATUSES: ScanStatus[] = ["open", "treating", "worse", "recovered"];

export interface DiseaseScan {
  id: string;
  crop: string;
  diseaseName: string;
  label: string | null;
  isHealthy: boolean;
  confidence: number;
  severity: string | null;
  engine: string;
  thumbnail: string | null;
  treatmentPoints: string[];
  preventionPoints: string[];
  status: ScanStatus;
  treatmentApplied: string | null;
  notes: string | null;
  followUpDate: string | null;
  recoveredAt: string | null;
  followUpDue: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DiseaseScanPage {
  items: DiseaseScan[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
  crops: string[];
}

export interface DiseaseScanUpdate {
  status?: ScanStatus;
  treatmentApplied?: string | null;
  notes?: string | null;
  followUpDate?: string | null;
}

export interface DiseaseStats {
  totalScans: number;
  diseasedScans: number;
  healthyScans: number;
  openCases: number;
  treatingCases: number;
  worseCases: number;
  recoveredCases: number;
  recoveryRate: number | null;
  avgRecoveryDays: number | null;
  followUpsDue: number;
  byMonth: { month: string; label: string; scans: number; diseased: number }[];
  topDiseases: { name: string; count: number }[];
  cropsAffected: { crop: string; scans: number; diseased: number }[];
  statusBreakdown: Record<string, number>;
  dueList: {
    id: string;
    crop: string;
    diseaseName: string;
    status: ScanStatus;
    followUpDate: string;
    daysOverdue: number;
    thumbnail: string | null;
  }[];
}

// --- Backend (snake_case) shapes -------------------------------------------

interface BackendScan {
  id: string;
  crop: string;
  disease_name: string;
  label: string | null;
  is_healthy: boolean;
  confidence: number;
  severity: string | null;
  engine: string;
  thumbnail: string | null;
  treatment_points: string[];
  prevention_points: string[];
  status: ScanStatus;
  treatment_applied: string | null;
  notes: string | null;
  follow_up_date: string | null;
  recovered_at: string | null;
  follow_up_due: boolean;
  created_at: string;
  updated_at: string;
}

interface BackendPage {
  items: BackendScan[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
  crops: string[];
}

interface BackendStats {
  total_scans: number;
  diseased_scans: number;
  healthy_scans: number;
  open_cases: number;
  treating_cases: number;
  worse_cases: number;
  recovered_cases: number;
  recovery_rate: number | null;
  avg_recovery_days: number | null;
  follow_ups_due: number;
  by_month: { month: string; label: string; scans: number; diseased: number }[];
  top_diseases: { name: string; count: number }[];
  crops_affected: { crop: string; scans: number; diseased: number }[];
  status_breakdown: Record<string, number>;
  due_list: {
    id: string;
    crop: string;
    disease_name: string;
    status: ScanStatus;
    follow_up_date: string;
    days_overdue: number;
    thumbnail: string | null;
  }[];
}

function mapScan(s: BackendScan): DiseaseScan {
  return {
    id: s.id,
    crop: s.crop,
    diseaseName: s.disease_name,
    label: s.label,
    isHealthy: s.is_healthy,
    confidence: Number(s.confidence),
    severity: s.severity,
    engine: s.engine,
    thumbnail: s.thumbnail,
    treatmentPoints: s.treatment_points ?? [],
    preventionPoints: s.prevention_points ?? [],
    status: s.status,
    treatmentApplied: s.treatment_applied,
    notes: s.notes,
    followUpDate: s.follow_up_date,
    recoveredAt: s.recovered_at,
    followUpDue: s.follow_up_due,
    createdAt: s.created_at,
    updatedAt: s.updated_at,
  };
}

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

/** One page of the farmer's past scans (newest first). */
export async function apiListScans(
  token: string,
  opts: { status?: ScanStatus | ""; crop?: string; page?: number; pageSize?: number } = {},
): Promise<DiseaseScanPage> {
  const qs = new URLSearchParams();
  if (opts.status) qs.set("status", opts.status);
  if (opts.crop) qs.set("crop", opts.crop);
  qs.set("page", String(opts.page ?? 1));
  qs.set("page_size", String(opts.pageSize ?? 10));
  const body = await request<BackendPage>(token, `/disease/history?${qs.toString()}`, {
    method: "GET",
  });
  return {
    items: (body.items ?? []).map(mapScan),
    total: body.total,
    page: body.page,
    pageSize: body.page_size,
    pages: body.pages,
    crops: body.crops ?? [],
  };
}

/** One scan with its tracking fields. */
export async function apiGetScan(token: string, id: string): Promise<DiseaseScan> {
  return mapScan(await request<BackendScan>(token, `/disease/history/${id}`, { method: "GET" }));
}

/** Update status / treatment / notes / follow-up date. */
export async function apiUpdateScan(
  token: string,
  id: string,
  input: DiseaseScanUpdate,
): Promise<DiseaseScan> {
  const payload: Record<string, unknown> = {};
  if (input.status !== undefined) payload.status = input.status;
  if (input.treatmentApplied !== undefined) payload.treatment_applied = input.treatmentApplied;
  if (input.notes !== undefined) payload.notes = input.notes;
  if (input.followUpDate !== undefined) payload.follow_up_date = input.followUpDate;
  const body = await request<BackendScan>(token, `/disease/history/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return mapScan(body);
}

/** Remove a scan from history. */
export async function apiDeleteScan(token: string, id: string): Promise<void> {
  await request<void>(token, `/disease/history/${id}`, { method: "DELETE" });
}

/** Aggregated stats for the history dashboard. */
export async function apiGetDiseaseStats(token: string, months = 6): Promise<DiseaseStats> {
  const b = await request<BackendStats>(token, `/disease/stats?months=${months}`, { method: "GET" });
  return {
    totalScans: b.total_scans,
    diseasedScans: b.diseased_scans,
    healthyScans: b.healthy_scans,
    openCases: b.open_cases,
    treatingCases: b.treating_cases,
    worseCases: b.worse_cases,
    recoveredCases: b.recovered_cases,
    recoveryRate: b.recovery_rate,
    avgRecoveryDays: b.avg_recovery_days,
    followUpsDue: b.follow_ups_due,
    byMonth: b.by_month ?? [],
    topDiseases: b.top_diseases ?? [],
    cropsAffected: b.crops_affected ?? [],
    statusBreakdown: b.status_breakdown ?? {},
    dueList: (b.due_list ?? []).map((d) => ({
      id: d.id,
      crop: d.crop,
      diseaseName: d.disease_name,
      status: d.status,
      followUpDate: d.follow_up_date,
      daysOverdue: d.days_overdue,
      thumbnail: d.thumbnail,
    })),
  };
}
