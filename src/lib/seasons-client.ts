"use client";

/**
 * Client for the season & yield tracker (profit calculator) endpoints.
 * Mirrors `expense-client.ts`: NEXT_PUBLIC_API_BASE_URL, snake_case ->
 * camelCase mapping and a bearer token on every call.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export type SeasonName = "kharif" | "rabi" | "zaid" | "perennial";
export type SeasonStatus = "planned" | "growing" | "harvested" | "sold";
export type RevenueBasis = "actual" | "partial" | "projected" | "none";

export const SEASON_NAMES: SeasonName[] = ["kharif", "rabi", "zaid", "perennial"];
export const SEASON_STATUSES: SeasonStatus[] = ["planned", "growing", "harvested", "sold"];

export interface Season {
  id: string;
  crop: string;
  season: SeasonName;
  year: number;
  areaAcres: number;
  sowingDate: string | null;
  expectedHarvestDate: string | null;
  actualHarvestDate: string | null;
  expectedYieldQtlPerAcre: number | null;
  actualYieldQtl: number | null;
  salePricePerQtl: number | null;
  quantitySoldQtl: number | null;
  status: SeasonStatus;
  notes: string | null;
  createdAt: string;
}

export type SeasonInput = Omit<Season, "id" | "createdAt">;

export interface CostByCategory {
  category: string;
  total: number;
  count: number;
  sharePct: number;
}

export interface LinkedExpense {
  id: string;
  category: string;
  amount: number;
  note: string | null;
  spentOn: string;
}

export interface SeasonPnL {
  season: Season;
  label: string;
  costWindowStart: string;
  costWindowEnd: string;
  totalCost: number;
  expenseCount: number;
  costByCategory: CostByCategory[];
  expenses: LinkedExpense[];
  yieldQtl: number;
  yieldBasis: "actual" | "expected" | "none";
  yieldPerAcre: number;
  pricePerQtl: number;
  priceBasis: "sale" | "market_live" | "market_reference" | "none";
  revenue: number;
  revenueBasis: RevenueBasis;
  actualRevenue: number;
  projectedRevenue: number;
  profit: number;
  profitPerAcre: number;
  marginPct: number | null;
  roiPct: number | null;
  costPerAcre: number;
  costPerQtl: number | null;
  breakEvenPrice: number | null;
  breakEvenYieldQtl: number | null;
  breakEvenYieldPerAcre: number | null;
}

export interface SeasonCompareItem {
  id: string;
  label: string;
  crop: string;
  season: string;
  year: number;
  status: SeasonStatus;
  areaAcres: number;
  totalCost: number;
  revenue: number;
  revenueBasis: RevenueBasis;
  profit: number;
  profitPerAcre: number;
  costPerAcre: number;
  yieldPerAcre: number;
  roiPct: number | null;
}

export interface SeasonCompare {
  items: SeasonCompareItem[];
  bestId: string | null;
  averageProfitPerAcre: number;
}

export interface SeasonSummary {
  year: number;
  seasonCount: number;
  byStatus: Record<string, number>;
  totalAreaAcres: number;
  totalCost: number;
  totalRevenue: number;
  actualRevenue: number;
  totalProfit: number;
  roiPct: number | null;
  bestLabel: string | null;
  bestProfitPerAcre: number | null;
  unlinkedExpenseTotal: number;
  seasons: SeasonCompareItem[];
}

export interface CostLine {
  label: string;
  amount: number;
}

export interface QuickCalcInput {
  areaAcres: number;
  yieldQtlPerAcre: number;
  pricePerQtl: number;
  costLines: CostLine[];
}

export interface QuickCalcResult {
  totalYieldQtl: number;
  revenue: number;
  totalCost: number;
  profit: number;
  profitPerAcre: number;
  marginPct: number | null;
  roiPct: number | null;
  costPerAcre: number;
  costPerQtl: number | null;
  breakEvenPrice: number | null;
  breakEvenYieldPerAcre: number | null;
  priceChanges: number[];
  sensitivity: { yieldChangePct: number; profits: number[] }[];
}

// --- Mapping helpers -------------------------------------------------------

type Raw = Record<string, unknown>;

const num = (v: unknown): number => Number(v ?? 0);
const numOrNull = (v: unknown): number | null =>
  v === null || v === undefined ? null : Number(v);

function mapSeason(r: Raw): Season {
  return {
    id: String(r.id),
    crop: String(r.crop),
    season: r.season as SeasonName,
    year: num(r.year),
    areaAcres: num(r.area_acres),
    sowingDate: (r.sowing_date as string | null) ?? null,
    expectedHarvestDate: (r.expected_harvest_date as string | null) ?? null,
    actualHarvestDate: (r.actual_harvest_date as string | null) ?? null,
    expectedYieldQtlPerAcre: numOrNull(r.expected_yield_qtl_per_acre),
    actualYieldQtl: numOrNull(r.actual_yield_qtl),
    salePricePerQtl: numOrNull(r.sale_price_per_qtl),
    quantitySoldQtl: numOrNull(r.quantity_sold_qtl),
    status: r.status as SeasonStatus,
    notes: (r.notes as string | null) ?? null,
    createdAt: String(r.created_at),
  };
}

export function mapCompareItem(r: Raw): SeasonCompareItem {
  return {
    id: String(r.id),
    label: String(r.label),
    crop: String(r.crop),
    season: String(r.season),
    year: num(r.year),
    status: r.status as SeasonStatus,
    areaAcres: num(r.area_acres),
    totalCost: num(r.total_cost),
    revenue: num(r.revenue),
    revenueBasis: r.revenue_basis as RevenueBasis,
    profit: num(r.profit),
    profitPerAcre: num(r.profit_per_acre),
    costPerAcre: num(r.cost_per_acre),
    yieldPerAcre: num(r.yield_per_acre),
    roiPct: numOrNull(r.roi_pct),
  };
}

export function mapPnl(r: Raw): SeasonPnL {
  return {
    season: mapSeason(r.season as Raw),
    label: String(r.label),
    costWindowStart: String(r.cost_window_start),
    costWindowEnd: String(r.cost_window_end),
    totalCost: num(r.total_cost),
    expenseCount: num(r.expense_count),
    costByCategory: ((r.cost_by_category as Raw[]) ?? []).map((c) => ({
      category: String(c.category),
      total: num(c.total),
      count: num(c.count),
      sharePct: num(c.share_pct),
    })),
    expenses: ((r.expenses as Raw[]) ?? []).map((e) => ({
      id: String(e.id),
      category: String(e.category),
      amount: num(e.amount),
      note: (e.note as string | null) ?? null,
      spentOn: String(e.spent_on),
    })),
    yieldQtl: num(r.yield_qtl),
    yieldBasis: r.yield_basis as SeasonPnL["yieldBasis"],
    yieldPerAcre: num(r.yield_per_acre),
    pricePerQtl: num(r.price_per_qtl),
    priceBasis: r.price_basis as SeasonPnL["priceBasis"],
    revenue: num(r.revenue),
    revenueBasis: r.revenue_basis as RevenueBasis,
    actualRevenue: num(r.actual_revenue),
    projectedRevenue: num(r.projected_revenue),
    profit: num(r.profit),
    profitPerAcre: num(r.profit_per_acre),
    marginPct: numOrNull(r.margin_pct),
    roiPct: numOrNull(r.roi_pct),
    costPerAcre: num(r.cost_per_acre),
    costPerQtl: numOrNull(r.cost_per_qtl),
    breakEvenPrice: numOrNull(r.break_even_price),
    breakEvenYieldQtl: numOrNull(r.break_even_yield_qtl),
    breakEvenYieldPerAcre: numOrNull(r.break_even_yield_per_acre),
  };
}

function toPayload(s: SeasonInput) {
  return {
    crop: s.crop,
    season: s.season,
    year: s.year,
    area_acres: s.areaAcres,
    sowing_date: s.sowingDate || null,
    expected_harvest_date: s.expectedHarvestDate || null,
    actual_harvest_date: s.actualHarvestDate || null,
    expected_yield_qtl_per_acre: s.expectedYieldQtlPerAcre,
    actual_yield_qtl: s.actualYieldQtl,
    sale_price_per_qtl: s.salePricePerQtl,
    quantity_sold_qtl: s.quantitySoldQtl,
    status: s.status,
    notes: s.notes || null,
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

// --- API -------------------------------------------------------------------

export async function apiListSeasons(token: string): Promise<Season[]> {
  const body = await request<Raw[]>(token, "/seasons");
  return (body ?? []).map(mapSeason);
}

export async function apiCreateSeason(token: string, input: SeasonInput): Promise<Season> {
  const body = await request<Raw>(token, "/seasons", {
    method: "POST",
    body: JSON.stringify(toPayload(input)),
  });
  return mapSeason(body);
}

export async function apiUpdateSeason(
  token: string,
  id: string,
  input: SeasonInput,
): Promise<Season> {
  const body = await request<Raw>(token, `/seasons/${id}`, {
    method: "PUT",
    body: JSON.stringify(toPayload(input)),
  });
  return mapSeason(body);
}

export async function apiDeleteSeason(token: string, id: string): Promise<void> {
  await request<void>(token, `/seasons/${id}`, { method: "DELETE" });
}

export async function apiGetSeasonPnl(token: string, id: string): Promise<SeasonPnL> {
  return mapPnl(await request<Raw>(token, `/seasons/${id}/pnl`));
}

export async function apiCompareSeasons(token: string): Promise<SeasonCompare> {
  const b = await request<Raw>(token, "/seasons/compare");
  return {
    items: ((b.items as Raw[]) ?? []).map(mapCompareItem),
    bestId: (b.best_id as string | null) ?? null,
    averageProfitPerAcre: num(b.average_profit_per_acre),
  };
}

export async function apiGetSeasonSummary(token: string, year?: number): Promise<SeasonSummary> {
  const b = await request<Raw>(token, `/seasons/summary${year ? `?year=${year}` : ""}`);
  return {
    year: num(b.year),
    seasonCount: num(b.season_count),
    byStatus: (b.by_status as Record<string, number>) ?? {},
    totalAreaAcres: num(b.total_area_acres),
    totalCost: num(b.total_cost),
    totalRevenue: num(b.total_revenue),
    actualRevenue: num(b.actual_revenue),
    totalProfit: num(b.total_profit),
    roiPct: numOrNull(b.roi_pct),
    bestLabel: (b.best_label as string | null) ?? null,
    bestProfitPerAcre: numOrNull(b.best_profit_per_acre),
    unlinkedExpenseTotal: num(b.unlinked_expense_total),
    seasons: ((b.seasons as Raw[]) ?? []).map(mapCompareItem),
  };
}

export async function apiQuickCalc(token: string, input: QuickCalcInput): Promise<QuickCalcResult> {
  const b = await request<Raw>(token, "/seasons/quick-calc", {
    method: "POST",
    body: JSON.stringify({
      area_acres: input.areaAcres,
      yield_qtl_per_acre: input.yieldQtlPerAcre,
      price_per_qtl: input.pricePerQtl,
      cost_lines: input.costLines,
    }),
  });
  return {
    totalYieldQtl: num(b.total_yield_qtl),
    revenue: num(b.revenue),
    totalCost: num(b.total_cost),
    profit: num(b.profit),
    profitPerAcre: num(b.profit_per_acre),
    marginPct: numOrNull(b.margin_pct),
    roiPct: numOrNull(b.roi_pct),
    costPerAcre: num(b.cost_per_acre),
    costPerQtl: numOrNull(b.cost_per_qtl),
    breakEvenPrice: numOrNull(b.break_even_price),
    breakEvenYieldPerAcre: numOrNull(b.break_even_yield_per_acre),
    priceChanges: (b.price_changes as number[]) ?? [],
    sensitivity: ((b.sensitivity as Raw[]) ?? []).map((row) => ({
      yieldChangePct: num(row.yield_change_pct),
      profits: ((row.profits as number[]) ?? []).map(Number),
    })),
  };
}
