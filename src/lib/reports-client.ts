"use client";

/**
 * Client for the downloadable-report endpoints. The backend returns
 * aggregated JSON; the reports screen lays it out as a print-ready A4 page
 * and the farmer saves it as PDF with the browser's print dialog.
 */

import {
  mapCompareItem,
  mapPnl,
  type SeasonCompareItem,
  type SeasonPnL,
} from "@/lib/seasons-client";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export interface FarmReport {
  kind: "annual" | "season";
  title: string;
  year: number;
  periodStart: string;
  periodEnd: string;
  generatedAt: string;
  farmer: { name: string | null; mobile: string; email: string };
  farm: {
    farmName: string | null;
    village: string | null;
    district: string | null;
    state: string | null;
    landSizeAcres: number | null;
    soilType: string | null;
    irrigationSource: string | null;
    primaryCrops: string[];
  } | null;
  kpis: {
    totalExpense: number;
    totalRevenue: number;
    totalProfit: number;
    roiPct: number | null;
    seasonCount: number;
    areaAcres: number;
  };
  expenseCount: number;
  expensesByCategory: { category: string; total: number; count: number; sharePct: number }[];
  expensesByMonth: { month: string; label: string; total: number }[];
  seasons: SeasonCompareItem[];
  seasonPnl: SeasonPnL | null;
  irrigation: {
    events: number;
    totalHours: number;
    totalLiters: number;
    totalWaterMm: number;
    byMethod: Record<string, number>;
  };
  pests: {
    reports: number;
    bySeverity: Record<string, number>;
    items: { pestKey: string; cropKey: string | null; severity: string; status: string; observedOn: string }[];
  };
}

type Raw = Record<string, unknown>;
const num = (v: unknown) => Number(v ?? 0);

function mapReport(b: Raw): FarmReport {
  const farm = b.farm as Raw | null;
  const kpis = b.kpis as Raw;
  const irr = b.irrigation as Raw;
  const pests = b.pests as Raw;
  return {
    kind: b.kind as FarmReport["kind"],
    title: String(b.title),
    year: num(b.year),
    periodStart: String(b.period_start),
    periodEnd: String(b.period_end),
    generatedAt: String(b.generated_at),
    farmer: b.farmer as FarmReport["farmer"],
    farm: farm
      ? {
          farmName: (farm.farm_name as string | null) ?? null,
          village: (farm.village as string | null) ?? null,
          district: (farm.district as string | null) ?? null,
          state: (farm.state as string | null) ?? null,
          landSizeAcres: farm.land_size_acres === null || farm.land_size_acres === undefined ? null : Number(farm.land_size_acres),
          soilType: (farm.soil_type as string | null) ?? null,
          irrigationSource: (farm.irrigation_source as string | null) ?? null,
          primaryCrops: (farm.primary_crops as string[]) ?? [],
        }
      : null,
    kpis: {
      totalExpense: num(kpis.total_expense),
      totalRevenue: num(kpis.total_revenue),
      totalProfit: num(kpis.total_profit),
      roiPct: kpis.roi_pct === null || kpis.roi_pct === undefined ? null : Number(kpis.roi_pct),
      seasonCount: num(kpis.season_count),
      areaAcres: num(kpis.area_acres),
    },
    expenseCount: num(b.expense_count),
    expensesByCategory: ((b.expenses_by_category as Raw[]) ?? []).map((c) => ({
      category: String(c.category),
      total: num(c.total),
      count: num(c.count),
      sharePct: num(c.share_pct),
    })),
    expensesByMonth: ((b.expenses_by_month as Raw[]) ?? []).map((m) => ({
      month: String(m.month),
      label: String(m.label),
      total: num(m.total),
    })),
    seasons: ((b.seasons as Raw[]) ?? []).map(mapCompareItem),
    seasonPnl: b.season_pnl ? mapPnl(b.season_pnl as Raw) : null,
    irrigation: {
      events: num(irr.events),
      totalHours: num(irr.total_hours),
      totalLiters: num(irr.total_liters),
      totalWaterMm: num(irr.total_water_mm),
      byMethod: (irr.by_method as Record<string, number>) ?? {},
    },
    pests: {
      reports: num(pests.reports),
      bySeverity: (pests.by_severity as Record<string, number>) ?? {},
      items: ((pests.items as Raw[]) ?? []).map((p) => ({
        pestKey: String(p.pest_key),
        cropKey: (p.crop_key as string | null) ?? null,
        severity: String(p.severity),
        status: String(p.status),
        observedOn: String(p.observed_on),
      })),
    },
  };
}

function parseError(data: unknown): string {
  const detail = (data as { detail?: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg as string;
  return "Something went wrong. Please try again.";
}

async function request(token: string, path: string): Promise<Raw> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error("Cannot reach the server. Please check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseError(data));
  return data as Raw;
}

/** Year report: profile, expenses, seasons, irrigation and pest activity. */
export async function apiGetAnnualReport(token: string, year: number): Promise<FarmReport> {
  return mapReport(await request(token, `/reports/annual?year=${year}`));
}

/** Report for a single season. */
export async function apiGetSeasonReport(token: string, seasonId: string): Promise<FarmReport> {
  return mapReport(await request(token, `/reports/season/${seasonId}`));
}
