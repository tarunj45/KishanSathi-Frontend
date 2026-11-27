"use client";

/**
 * Client for the market forecast endpoints: price forecast, sell-or-hold
 * advice and mandi comparison. Mirrors `expense-client.ts`: talks to
 * NEXT_PUBLIC_API_BASE_URL, maps snake_case to camelCase and attaches the
 * bearer token on every call.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export interface Bilingual {
  en: string;
  hi: string;
}

export type ForecastModel = "linear_seasonal" | "holt" | "blend";
export type ForecastSource = "live" | "mixed" | "reference";
export type ForecastQuality = "good" | "limited" | "reference_only";
export type ForecastAccuracy = "high" | "medium" | "low" | "unknown";
export type SellVerdict = "sell_now" | "hold_n_days" | "sell_partially";

export interface ForecastHistoryPoint {
  date: string;
  label: string;
  price: number;
  real: boolean;
}

export interface ForecastPoint {
  date: string;
  label: string;
  price: number;
  lower: number;
  upper: number;
}

export interface ModelBacktest {
  model: "linear_seasonal" | "holt";
  mapePct: number | null;
  weight: number;
}

export interface PriceForecast {
  crop: string;
  state: string | null;
  asOf: string;
  currentPrice: number;
  horizonDays: number;
  history: ForecastHistoryPoint[];
  forecast: ForecastPoint[];
  model: ForecastModel;
  models: ModelBacktest[];
  backtestDays: number;
  backtestMapePct: number | null;
  accuracy: ForecastAccuracy;
  residualStd: number;
  bandLevelPct: number;
  peakPrice: number;
  peakDate: string;
  peakInDays: number;
  endPrice: number;
  expectedChangePct: number;
  endChangePct: number;
  direction: "rising" | "falling" | "stable";
  source: ForecastSource;
  realPoints: number;
  totalPoints: number;
  quality: ForecastQuality;
  notes: Bilingual[];
  disclaimer: Bilingual;
}

export interface HoldScenario {
  days: number;
  date: string;
  expectedPrice: number;
  lowPrice: number;
  storageCostPerQtl: number;
  netPerQtl: number;
  gainPerQtl: number;
  gainTotal: number;
  probBelowTodayPct: number;
}

export interface MspInfo {
  crop: string;
  msp: number;
  season: string;
  note: string;
}

export interface SellAdvice {
  crop: string;
  quantityQtl: number;
  currentPrice: number;
  sellNowValue: number;
  verdict: SellVerdict;
  holdDays: number;
  sellNowQty: number;
  holdQty: number;
  targetPrice: number;
  expectedGainPerQtl: number;
  expectedGainTotal: number;
  riskOfLossPct: number;
  scenarios: HoldScenario[];
  msp: MspInfo | null;
  belowMsp: boolean;
  mspGapPerQtl: number;
  headline: Bilingual;
  reasons: Bilingual[];
  accuracy: ForecastAccuracy;
  backtestMapePct: number | null;
  source: ForecastSource;
  disclaimer: Bilingual;
}

export interface SellAdviceInput {
  crop: string;
  quantityQtl: number;
  storageCostPerQtlMonth: number;
  storageLossPctMonth?: number;
  horizonDays?: number;
}

export interface MandiNetQuote {
  rank: number;
  market: string;
  district: string;
  state: string;
  variety: string;
  modalPrice: number;
  arrivalDate: string;
  distanceKm: number | null;
  distanceMethod: "haversine" | "estimate" | "unknown";
  transportCostPerQtl: number;
  netPricePerQtl: number;
  netTotal: number;
  isBest: boolean;
}

export interface MandiComparison {
  crop: string;
  quantityQtl: number;
  transportRatePerQtlKm: number;
  origin: string | null;
  originMethod: "farm_coordinates" | "district_lookup" | "state_only" | "none";
  source: "agmarknet" | "reference";
  quotes: MandiNetQuote[];
  bestMarket: string | null;
  extraVsNearestTotal: number;
  methodNote: Bilingual;
}

// --- Backend (snake_case) shapes -------------------------------------------

interface BackendForecast {
  crop: string;
  state: string | null;
  as_of: string;
  current_price: number;
  horizon_days: number;
  history: ForecastHistoryPoint[];
  forecast: ForecastPoint[];
  model: ForecastModel;
  models: { model: "linear_seasonal" | "holt"; mape_pct: number | null; weight: number }[];
  backtest_days: number;
  backtest_mape_pct: number | null;
  accuracy: ForecastAccuracy;
  residual_std: number;
  band_level_pct: number;
  peak_price: number;
  peak_date: string;
  peak_in_days: number;
  end_price: number;
  expected_change_pct: number;
  end_change_pct: number;
  direction: "rising" | "falling" | "stable";
  source: ForecastSource;
  real_points: number;
  total_points: number;
  quality: ForecastQuality;
  notes: Bilingual[];
  disclaimer: Bilingual;
}

interface BackendScenario {
  days: number;
  date: string;
  expected_price: number;
  low_price: number;
  storage_cost_per_qtl: number;
  net_per_qtl: number;
  gain_per_qtl: number;
  gain_total: number;
  prob_below_today_pct: number;
}

interface BackendSellAdvice {
  crop: string;
  quantity_qtl: number;
  current_price: number;
  sell_now_value: number;
  verdict: SellVerdict;
  hold_days: number;
  sell_now_qty: number;
  hold_qty: number;
  target_price: number;
  expected_gain_per_qtl: number;
  expected_gain_total: number;
  risk_of_loss_pct: number;
  scenarios: BackendScenario[];
  msp: MspInfo | null;
  below_msp: boolean;
  msp_gap_per_qtl: number;
  headline: Bilingual;
  reasons: Bilingual[];
  accuracy: ForecastAccuracy;
  backtest_mape_pct: number | null;
  source: ForecastSource;
  disclaimer: Bilingual;
}

interface BackendNetQuote {
  rank: number;
  market: string;
  district: string;
  state: string;
  variety: string;
  modal_price: number;
  arrival_date: string;
  distance_km: number | null;
  distance_method: "haversine" | "estimate" | "unknown";
  transport_cost_per_qtl: number;
  net_price_per_qtl: number;
  net_total: number;
  is_best: boolean;
}

interface BackendComparison {
  crop: string;
  quantity_qtl: number;
  transport_rate_per_qtl_km: number;
  origin: string | null;
  origin_method: MandiComparison["originMethod"];
  source: "agmarknet" | "reference";
  quotes: BackendNetQuote[];
  best_market: string | null;
  extra_vs_nearest_total: number;
  method_note: Bilingual;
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
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseError(data));
  return data as T;
}

/** Daily price forecast with confidence band for the next `days` days. */
export async function apiGetPriceForecast(
  token: string,
  crop: string,
  days = 14,
): Promise<PriceForecast> {
  const b = await request<BackendForecast>(
    token,
    `/market/forecast/${encodeURIComponent(crop)}?days=${days}`,
  );
  return {
    crop: b.crop,
    state: b.state,
    asOf: b.as_of,
    currentPrice: b.current_price,
    horizonDays: b.horizon_days,
    history: b.history ?? [],
    forecast: b.forecast ?? [],
    model: b.model,
    models: (b.models ?? []).map((m) => ({
      model: m.model,
      mapePct: m.mape_pct,
      weight: m.weight,
    })),
    backtestDays: b.backtest_days,
    backtestMapePct: b.backtest_mape_pct,
    accuracy: b.accuracy,
    residualStd: b.residual_std,
    bandLevelPct: b.band_level_pct,
    peakPrice: b.peak_price,
    peakDate: b.peak_date,
    peakInDays: b.peak_in_days,
    endPrice: b.end_price,
    expectedChangePct: b.expected_change_pct,
    endChangePct: b.end_change_pct,
    direction: b.direction,
    source: b.source,
    realPoints: b.real_points,
    totalPoints: b.total_points,
    quality: b.quality,
    notes: b.notes ?? [],
    disclaimer: b.disclaimer,
  };
}

/** Sell now / hold N days / sell partially, net of storage cost and risk. */
export async function apiGetSellAdvice(
  token: string,
  input: SellAdviceInput,
): Promise<SellAdvice> {
  const b = await request<BackendSellAdvice>(token, "/market/sell-advice", {
    method: "POST",
    body: JSON.stringify({
      crop: input.crop,
      quantity_qtl: input.quantityQtl,
      storage_cost_per_qtl_month: input.storageCostPerQtlMonth,
      storage_loss_pct_month: input.storageLossPctMonth ?? 0.5,
      horizon_days: input.horizonDays ?? 30,
    }),
  });
  return {
    crop: b.crop,
    quantityQtl: b.quantity_qtl,
    currentPrice: b.current_price,
    sellNowValue: b.sell_now_value,
    verdict: b.verdict,
    holdDays: b.hold_days,
    sellNowQty: b.sell_now_qty,
    holdQty: b.hold_qty,
    targetPrice: b.target_price,
    expectedGainPerQtl: b.expected_gain_per_qtl,
    expectedGainTotal: b.expected_gain_total,
    riskOfLossPct: b.risk_of_loss_pct,
    scenarios: (b.scenarios ?? []).map((s) => ({
      days: s.days,
      date: s.date,
      expectedPrice: s.expected_price,
      lowPrice: s.low_price,
      storageCostPerQtl: s.storage_cost_per_qtl,
      netPerQtl: s.net_per_qtl,
      gainPerQtl: s.gain_per_qtl,
      gainTotal: s.gain_total,
      probBelowTodayPct: s.prob_below_today_pct,
    })),
    msp: b.msp,
    belowMsp: b.below_msp,
    mspGapPerQtl: b.msp_gap_per_qtl,
    headline: b.headline,
    reasons: b.reasons ?? [],
    accuracy: b.accuracy,
    backtestMapePct: b.backtest_mape_pct,
    source: b.source,
    disclaimer: b.disclaimer,
  };
}

/** Mandis ranked by net realisation (price minus transport cost). */
export async function apiCompareMandis(
  token: string,
  crop: string,
  quantityQtl: number,
  transportRatePerQtlKm: number,
): Promise<MandiComparison> {
  const qs = new URLSearchParams({
    quantity_qtl: String(quantityQtl),
    transport_rate_per_qtl_km: String(transportRatePerQtlKm),
  });
  const b = await request<BackendComparison>(
    token,
    `/market/compare/${encodeURIComponent(crop)}?${qs.toString()}`,
  );
  return {
    crop: b.crop,
    quantityQtl: b.quantity_qtl,
    transportRatePerQtlKm: b.transport_rate_per_qtl_km,
    origin: b.origin,
    originMethod: b.origin_method,
    source: b.source,
    quotes: (b.quotes ?? []).map((q) => ({
      rank: q.rank,
      market: q.market,
      district: q.district,
      state: q.state,
      variety: q.variety,
      modalPrice: q.modal_price,
      arrivalDate: q.arrival_date,
      distanceKm: q.distance_km,
      distanceMethod: q.distance_method,
      transportCostPerQtl: q.transport_cost_per_qtl,
      netPricePerQtl: q.net_price_per_qtl,
      netTotal: q.net_total,
      isBest: q.is_best,
    })),
    bestMarket: b.best_market,
    extraVsNearestTotal: b.extra_vs_nearest_total,
    methodNote: b.method_note,
  };
}
