export interface AuthUser {
  id: string;
  mobile: string;
  email: string;
  language_pref?: string;
  /** Whether the one-time farmer onboarding has been completed. */
  onboarded?: boolean;
  /** Collected during onboarding; used for greetings and personalization. */
  fullName?: string;
}

export interface AuthSession {
  token: string;
  refreshToken: string;
  user: AuthUser;
}

// The FastAPI backend base URL. Configure via NEXT_PUBLIC_API_BASE_URL.
const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

interface BackendUser {
  id: string;
  mobile: string;
  email: string;
  full_name?: string | null;
  language_pref: string;
  onboarded: boolean;
}

interface BackendAuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: BackendUser;
}

function mapUser(u: BackendUser): AuthUser {
  return {
    id: String(u.id),
    mobile: u.mobile,
    email: u.email,
    language_pref: u.language_pref,
    onboarded: u.onboarded,
    fullName: u.full_name ?? undefined,
  };
}

function parseError(data: unknown): string {
  const detail = (data as { detail?: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg as string;
  return "Something went wrong. Please try again.";
}

async function request<T>(
  path: string,
  init: RequestInit,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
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

async function postAuth(path: string, payload: unknown): Promise<AuthSession> {
  const body = await request<BackendAuthResponse>(path, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return {
    token: body.access_token,
    refreshToken: body.refresh_token,
    user: mapUser(body.user),
  };
}

export function apiLogin(identifier: string, password: string) {
  return postAuth("/auth/login", { identifier, password });
}

export function apiSignup(input: {
  mobile: string;
  email: string;
  password: string;
  confirmPassword: string;
}) {
  return postAuth("/auth/signup", {
    mobile: input.mobile,
    email: input.email,
    password: input.password,
    confirm_password: input.confirmPassword,
  });
}

export interface OnboardingPayload {
  full_name: string;
  mobile?: string;
  email?: string;
  village?: string;
  district: string;
  state: string;
  pincode?: string;
  land_size_acres?: number | null;
  primary_crop?: string;
  soil_type?: string;
  irrigation_source?: string;
  language: string;
}

export interface FarmProfileData {
  farm_name?: string | null;
  village?: string | null;
  district?: string | null;
  state?: string | null;
  pincode?: string | null;
  land_size_acres?: number | null;
  soil_type?: string | null;
  primary_crops?: string[] | null;
  irrigation_source?: string | null;
}

/** Fetches the saved farm profile, or null if none exists yet. */
export async function apiGetProfile(
  token: string,
): Promise<FarmProfileData | null> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/farm-profile`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error(
      "Cannot reach the server. Please check your connection and try again.",
    );
  }
  if (res.status === 404) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseError(data));
  return data as FarmProfileData;
}

/** Saves the one-time farmer profile; returns the updated user. */
export async function apiCompleteProfile(
  token: string,
  payload: OnboardingPayload,
): Promise<AuthUser> {
  const user = await request<BackendUser>("/auth/complete-profile", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return mapUser(user);
}

// --- Dashboard --------------------------------------------------------------

interface BackendStatCard {
  label: string;
  value: string;
  delta: string;
  tone: "green" | "amber" | "blue" | "rose";
}

interface BackendWeeklyTrend {
  day: string;
  rainfall: number;
  soil_moisture: number;
  market_index: number;
}

export interface CurrentWeatherData {
  temperature: number | null;
  humidity: number | null;
  windSpeed: number | null;
  condition: string;
  soilMoisture: number | null;
  rainNext48h: number;
}

export interface ForecastDayData {
  day: string;
  date: string;
  tempMax: number | null;
  tempMin: number | null;
  rain: number;
  rainChance: number;
  condition: string;
}

export interface MarketPriceData {
  crop: string;
  price: number;
  unit: string;
  changePct: number;
  trend: "up" | "down" | "flat";
}

export interface TaskData {
  title: string;
  detail: string;
  tone: "green" | "amber" | "blue" | "rose";
  due: string;
}

interface BackendCurrentWeather {
  temperature: number | null;
  humidity: number | null;
  wind_speed: number | null;
  condition: string;
  soil_moisture: number | null;
  rain_next_48h: number;
}

interface BackendForecastDay {
  day: string;
  date: string;
  temp_max: number | null;
  temp_min: number | null;
  rain: number;
  rain_chance: number;
  condition: string;
}

interface BackendMarketPrice {
  crop: string;
  price: number;
  unit: string;
  change_pct: number;
  trend: "up" | "down" | "flat";
}

interface BackendTask {
  title: string;
  detail: string;
  tone: "green" | "amber" | "blue" | "rose";
  due: string;
}

interface BackendDashboardSummary {
  greeting: string;
  farm_name: string;
  location: string;
  stats: BackendStatCard[];
  alerts: string[];
  weekly_trends: BackendWeeklyTrend[];
  current_weather: BackendCurrentWeather;
  forecast: BackendForecastDay[];
  market_prices: BackendMarketPrice[];
  tasks: BackendTask[];
}

/**
 * The shape the dashboard UI consumes (camelCase). Kept local so this module
 * stays the single place that talks to the backend.
 */
export interface DashboardSummaryData {
  greeting: string;
  farmName: string;
  location: string;
  stats: BackendStatCard[];
  alerts: string[];
  weeklyTrends: Array<{
    day: string;
    rainfall: number;
    soilMoisture: number;
    marketIndex: number;
  }>;
  currentWeather: CurrentWeatherData;
  forecast: ForecastDayData[];
  marketPrices: MarketPriceData[];
  tasks: TaskData[];
}

function mapCurrentWeather(c: BackendCurrentWeather): CurrentWeatherData {
  return {
    temperature: c.temperature,
    humidity: c.humidity,
    windSpeed: c.wind_speed,
    condition: c.condition,
    soilMoisture: c.soil_moisture,
    rainNext48h: c.rain_next_48h,
  };
}

function mapForecast(f: BackendForecastDay): ForecastDayData {
  return {
    day: f.day,
    date: f.date,
    tempMax: f.temp_max,
    tempMin: f.temp_min,
    rain: f.rain,
    rainChance: f.rain_chance,
    condition: f.condition,
  };
}

function mapMarketPrice(m: BackendMarketPrice): MarketPriceData {
  return {
    crop: m.crop,
    price: m.price,
    unit: m.unit,
    changePct: m.change_pct,
    trend: m.trend,
  };
}

/** Fetches the live dashboard summary for the signed-in farmer. */
export async function apiGetDashboardSummary(
  token: string,
): Promise<DashboardSummaryData> {
  const body = await request<BackendDashboardSummary>("/dashboard/summary", {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  return {
    greeting: body.greeting,
    farmName: body.farm_name,
    location: body.location,
    stats: body.stats,
    alerts: body.alerts,
    weeklyTrends: (body.weekly_trends ?? []).map((t) => ({
      day: t.day,
      rainfall: t.rainfall,
      soilMoisture: t.soil_moisture,
      marketIndex: t.market_index,
    })),
    currentWeather: mapCurrentWeather(
      body.current_weather ?? {
        temperature: null,
        humidity: null,
        wind_speed: null,
        condition: "—",
        soil_moisture: null,
        rain_next_48h: 0,
      },
    ),
    forecast: (body.forecast ?? []).map(mapForecast),
    marketPrices: (body.market_prices ?? []).map(mapMarketPrice),
    tasks: body.tasks ?? [],
  };
}

// --- Weather + Market -------------------------------------------------------

interface BackendWeatherResponse {
  location: string;
  latitude: number;
  longitude: number;
  current: BackendCurrentWeather;
  forecast: BackendForecastDay[];
  advisories: string[];
}

export interface WeatherData {
  location: string;
  current: CurrentWeatherData;
  forecast: ForecastDayData[];
  advisories: string[];
}

/** Live weather for the farmer's saved location. */
export async function apiGetWeather(token: string): Promise<WeatherData> {
  const body = await request<BackendWeatherResponse>("/weather", {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  return {
    location: body.location,
    current: mapCurrentWeather(body.current),
    forecast: (body.forecast ?? []).map(mapForecast),
    advisories: body.advisories ?? [],
  };
}

/** Live-ish mandi prices for the farmer's crops (or a default basket). */
export async function apiGetMarketPrices(
  token: string,
): Promise<MarketPriceData[]> {
  const body = await request<BackendMarketPrice[]>("/market/prices", {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  return (body ?? []).map(mapMarketPrice);
}

// --- Rich market board (trends + recommendations) --------------------------

export type MarketTrend = "up" | "down" | "flat";
export type MarketRecommendation = "sell" | "hold" | "wait";

interface BackendTrendPoint {
  date: string;
  label: string;
  price: number;
  min_price?: number | null;
  max_price?: number | null;
}

interface BackendMandiQuote {
  market: string;
  district: string;
  state: string;
  variety: string;
  grade: string;
  min_price: number;
  max_price: number;
  modal_price: number;
  arrival_date: string;
}

interface BackendMarketCrop {
  crop: string;
  unit: string;
  price: number;
  min_price: number;
  max_price: number;
  change_pct: number;
  trend: MarketTrend;
  week_low: number;
  week_high: number;
  week_avg: number;
  month_low: number;
  month_high: number;
  month_avg: number;
  last_year_price: number;
  yoy_change_pct: number;
  arrival_date: string;
  mandi_count: number;
  history: BackendTrendPoint[];
  last_year_history: BackendTrendPoint[];
  mandis: BackendMandiQuote[];
  recommendation: MarketRecommendation;
  recommendation_reason: string;
  best_sell_window: string;
  source: string;
}

interface BackendMarketOverview {
  location: string;
  state: string | null;
  live: boolean;
  current: BackendMarketCrop[];
  popular: BackendMarketCrop[];
  available_crops: string[];
}

export interface TrendPoint {
  date: string;
  label: string;
  price: number;
  minPrice: number | null;
  maxPrice: number | null;
}

export interface MandiQuote {
  market: string;
  district: string;
  state: string;
  variety: string;
  grade: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  arrivalDate: string;
}

export interface MarketCrop {
  crop: string;
  unit: string;
  price: number;
  minPrice: number;
  maxPrice: number;
  changePct: number;
  trend: MarketTrend;
  weekLow: number;
  weekHigh: number;
  weekAvg: number;
  monthLow: number;
  monthHigh: number;
  monthAvg: number;
  lastYearPrice: number;
  yoyChangePct: number;
  arrivalDate: string;
  mandiCount: number;
  history: TrendPoint[];
  lastYearHistory: TrendPoint[];
  mandis: MandiQuote[];
  recommendation: MarketRecommendation;
  recommendationReason: string;
  bestSellWindow: string;
  source: string;
}

export interface MarketOverview {
  location: string;
  state: string | null;
  live: boolean;
  current: MarketCrop[];
  popular: MarketCrop[];
  availableCrops: string[];
}

function mapTrendPoint(p: BackendTrendPoint): TrendPoint {
  return {
    date: p.date,
    label: p.label,
    price: p.price,
    minPrice: p.min_price ?? null,
    maxPrice: p.max_price ?? null,
  };
}

function mapMarketCrop(m: BackendMarketCrop): MarketCrop {
  return {
    crop: m.crop,
    unit: m.unit,
    price: m.price,
    minPrice: m.min_price,
    maxPrice: m.max_price,
    changePct: m.change_pct,
    trend: m.trend,
    weekLow: m.week_low,
    weekHigh: m.week_high,
    weekAvg: m.week_avg,
    monthLow: m.month_low,
    monthHigh: m.month_high,
    monthAvg: m.month_avg,
    lastYearPrice: m.last_year_price,
    yoyChangePct: m.yoy_change_pct,
    arrivalDate: m.arrival_date,
    mandiCount: m.mandi_count,
    history: (m.history ?? []).map(mapTrendPoint),
    lastYearHistory: (m.last_year_history ?? []).map(mapTrendPoint),
    mandis: (m.mandis ?? []).map((q) => ({
      market: q.market,
      district: q.district,
      state: q.state,
      variety: q.variety,
      grade: q.grade,
      minPrice: q.min_price,
      maxPrice: q.max_price,
      modalPrice: q.modal_price,
      arrivalDate: q.arrival_date,
    })),
    recommendation: m.recommendation,
    recommendationReason: m.recommendation_reason,
    bestSellWindow: m.best_sell_window,
    source: m.source,
  };
}

/** Full market board: current crops (highlighted) + popular crops + trends. */
export async function apiGetMarketOverview(
  token: string,
  crops?: string[],
): Promise<MarketOverview> {
  const qs =
    crops && crops.length
      ? `?${crops.map((c) => `crops=${encodeURIComponent(c)}`).join("&")}`
      : "";
  const body = await request<BackendMarketOverview>(`/market/overview${qs}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  return {
    location: body.location,
    state: body.state,
    live: body.live,
    current: (body.current ?? []).map(mapMarketCrop),
    popular: (body.popular ?? []).map(mapMarketCrop),
    availableCrops: body.available_crops ?? [],
  };
}

/** Detailed price + trends + recommendation for a single crop. */
export async function apiGetMarketCrop(
  token: string,
  crop: string,
): Promise<MarketCrop> {
  const body = await request<BackendMarketCrop>(
    `/market/crop/${encodeURIComponent(crop)}`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  return mapMarketCrop(body);
}

// --- Disease detection ------------------------------------------------------

export interface DiseasePredictionAlternative {
  label: string;
  name: string;
  crop: string;
  confidence: number;
}

export interface DiseasePrediction {
  label: string;
  crop: string;
  name: string;
  healthy: boolean;
  confidence: number;
  description: string;
  treatment: string[];
  prevention: string[];
  // Optional richer fields (present when the Gemini vision engine is used).
  model_label?: string | null;
  low_confidence?: boolean;
  alternatives?: DiseasePredictionAlternative[];
  source?: string; // "gemini" | "local-model"
  symptoms?: string[];
  cause?: string | null;
  severity?: string | null;
  image_quality?: string | null;
  // Detailed India-focused farmer report.
  crop_scientific?: string | null;
  growth_stage?: string | null;
  local_name?: string | null;
  why?: string | null;
  recognise?: string[];
  do_now?: string[];
  treatment_chemical?: string[];
  treatment_cultural?: string[];
  treatment_avoid?: string[];
  needs_confirmation?: boolean;
  safety_precautions?: string[];
  contact_expert?: string | null;
  farmer_summary?: string | null;
  more_info_needed?: string | null;
}

/** Uploads a leaf image and returns an AI-assisted diagnosis. */
export async function apiDetectDisease(
  token: string,
  file: File,
): Promise<DiseasePrediction> {
  const form = new FormData();
  form.append("file", file);
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/disease/detect`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
  } catch {
    throw new Error(
      "Cannot reach the server. Please check your connection and try again.",
    );
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseError(data));
  return data as DiseasePrediction;
}

// --- Crop advisory ----------------------------------------------------------

export type WaterNeed = "low" | "medium" | "high";

interface BackendCropListItem {
  key: string;
  name: string;
  category: string;
  seasons: string[];
  water_need: WaterNeed;
}

interface BackendCropCatalog {
  categories: Record<string, string>;
  soils: Record<string, string>;
  seasons: Record<string, string>;
  crops: BackendCropListItem[];
}

export interface CropListItem {
  key: string;
  name: string;
  category: string;
  seasons: string[];
  waterNeed: WaterNeed;
}

export interface CropCatalog {
  categories: Record<string, string>;
  soils: Record<string, string>;
  seasons: Record<string, string>;
  crops: CropListItem[];
}

interface BackendRecommendationItem {
  crop_key: string;
  name: string;
  category: string;
  score: number;
  reasons: string[];
  cautions: string[];
  duration_days: number;
  water_need: WaterNeed;
  seasons: string[];
}

interface BackendAdvisoryResponse {
  location: string;
  season: string;
  soil_type: string | null;
  temperature_c: number | null;
  rainfall_mm: number | null;
  soil_ph: number | null;
  summary: string;
  recommendations: BackendRecommendationItem[];
}

export interface RecommendationItem {
  cropKey: string;
  name: string;
  category: string;
  score: number;
  reasons: string[];
  cautions: string[];
  durationDays: number;
  waterNeed: WaterNeed;
  seasons: string[];
}

export interface AdvisoryResult {
  location: string;
  season: string;
  soilType: string | null;
  temperatureC: number | null;
  rainfallMm: number | null;
  soilPh: number | null;
  summary: string;
  recommendations: RecommendationItem[];
}

interface BackendCropDetail extends BackendRecommendationItem {
  npk: string;
  spacing: string;
  steps: string[];
  market_note: string | null;
}

export interface CropDetail extends RecommendationItem {
  npk: string;
  spacing: string;
  steps: string[];
  marketNote: string | null;
}

/** What the farmer submits. All fields optional — the backend fills gaps from
 *  the saved farm profile and live weather. */
export interface AdvisoryRequestInput {
  soilType?: string;
  season?: "kharif" | "rabi" | "zaid" | "perennial";
  temperatureC?: number;
  rainfallMm?: number;
  soilPh?: number;
  irrigationAvailable?: boolean;
  category?: string;
  village?: string;
  district?: string;
  state?: string;
  limit?: number;
}

function mapRecommendation(r: BackendRecommendationItem): RecommendationItem {
  return {
    cropKey: r.crop_key,
    name: r.name,
    category: r.category,
    score: r.score,
    reasons: r.reasons ?? [],
    cautions: r.cautions ?? [],
    durationDays: r.duration_days,
    waterNeed: r.water_need,
    seasons: r.seasons ?? [],
  };
}

/** All crops + category/soil/season labels for building the picker & filters. */
export async function apiGetCropCatalog(token: string): Promise<CropCatalog> {
  const body = await request<BackendCropCatalog>("/crop-advisory/catalog", {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  return {
    categories: body.categories ?? {},
    soils: body.soils ?? {},
    seasons: body.seasons ?? {},
    crops: (body.crops ?? []).map((c) => ({
      key: c.key,
      name: c.name,
      category: c.category,
      seasons: c.seasons ?? [],
      waterNeed: c.water_need,
    })),
  };
}

/** Ranked, location-aware crop recommendations for the given conditions. */
export async function apiGetCropAdvisory(
  token: string,
  input: AdvisoryRequestInput = {},
): Promise<AdvisoryResult> {
  const payload = {
    soil_type: input.soilType,
    season: input.season,
    temperature_c: input.temperatureC,
    rainfall_mm: input.rainfallMm,
    soil_ph: input.soilPh,
    irrigation_available: input.irrigationAvailable,
    category: input.category,
    village: input.village,
    district: input.district,
    state: input.state,
    limit: input.limit ?? 8,
  };
  const body = await request<BackendAdvisoryResponse>(
    "/crop-advisory/recommend",
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    },
  );
  return {
    location: body.location,
    season: body.season,
    soilType: body.soil_type,
    temperatureC: body.temperature_c,
    rainfallMm: body.rainfall_mm,
    soilPh: body.soil_ph,
    summary: body.summary,
    recommendations: (body.recommendations ?? []).map(mapRecommendation),
  };
}

// --- Current crop live advisory --------------------------------------------

export type TaskPriority = "high" | "medium" | "low";

interface BackendCurrentCropTask {
  title: string;
  detail: string;
  priority: TaskPriority;
  category: string;
}

interface BackendCurrentCropAdvisory {
  crop_key: string;
  name: string;
  category: string;
  score: number;
  location: string;
  season: string;
  temperature_c: number | null;
  rain_next_48h: number | null;
  soil_moisture_pct: number | null;
  condition: string | null;
  headline: string;
  tasks: BackendCurrentCropTask[];
  reasons: string[];
  cautions: string[];
  water_need: WaterNeed;
  duration_days: number;
  npk: string;
  spacing: string;
  steps: string[];
  seasons: string[];
}

export interface CurrentCropTask {
  title: string;
  detail: string;
  priority: TaskPriority;
  category: string;
}

export interface CurrentCropAdvisory {
  cropKey: string;
  name: string;
  category: string;
  score: number;
  location: string;
  season: string;
  temperatureC: number | null;
  rainNext48h: number | null;
  soilMoisturePct: number | null;
  condition: string | null;
  headline: string;
  tasks: CurrentCropTask[];
  reasons: string[];
  cautions: string[];
  waterNeed: WaterNeed;
  durationDays: number;
  npk: string;
  spacing: string;
  steps: string[];
  seasons: string[];
}

/** Live "what to do now" advisory for the farmer's current crop. If cropKey is
 *  omitted the backend uses the primary crop from the saved farm profile. */
export async function apiGetCurrentCropAdvisory(
  token: string,
  cropKey?: string,
): Promise<CurrentCropAdvisory> {
  const qs = cropKey ? `?crop_key=${encodeURIComponent(cropKey)}` : "";
  const body = await request<BackendCurrentCropAdvisory>(
    `/crop-advisory/current${qs}`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  return {
    cropKey: body.crop_key,
    name: body.name,
    category: body.category,
    score: body.score,
    location: body.location,
    season: body.season,
    temperatureC: body.temperature_c,
    rainNext48h: body.rain_next_48h,
    soilMoisturePct: body.soil_moisture_pct,
    condition: body.condition,
    headline: body.headline,
    tasks: body.tasks ?? [],
    reasons: body.reasons ?? [],
    cautions: body.cautions ?? [],
    waterNeed: body.water_need,
    durationDays: body.duration_days,
    npk: body.npk,
    spacing: body.spacing,
    steps: body.steps ?? [],
    seasons: body.seasons ?? [],
  };
}

/** A detailed, actionable growing plan for one crop. */
export async function apiGetCropDetail(
  token: string,
  cropKey: string,
): Promise<CropDetail> {
  const body = await request<BackendCropDetail>(
    `/crop-advisory/crop/${encodeURIComponent(cropKey)}`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  return {
    ...mapRecommendation(body),
    npk: body.npk,
    spacing: body.spacing,
    steps: body.steps ?? [],
    marketNote: body.market_note,
  };
}

// --- Voice assistant --------------------------------------------------------

export interface VoiceAnswer {
  id: string;
  question: string;
  answer: string;
  steps: string[];
  topic: string;
  language: string;
  follow_up: string[];
  source: string;
  created_at: string;
}

export interface VoiceHistoryItem {
  id: string;
  question: string;
  answer: string;
  topic: string;
  language: string;
  created_at: string;
}

export interface VoiceTrendingTopic {
  question: string;
  topic: string;
  count: number;
}

export interface VoiceNearbyTrending {
  scope: "district" | "state" | "all";
  location: string | null;
  topics: VoiceTrendingTopic[];
}

export interface VoiceStatus {
  groq_enabled?: boolean;
  gemini_enabled?: boolean;
  ai_enabled?: boolean;
}

/** Whether the backend has an AI text engine (Groq or Gemini) configured. */
export async function apiGetVoiceStatus(): Promise<VoiceStatus> {
  try {
    return await request<VoiceStatus>("/voice/status", { method: "GET" });
  } catch {
    return { ai_enabled: false };
  }
}

/** Ask a farming question; the backend answers and saves it to history. */
export async function apiAskVoice(
  token: string,
  question: string,
): Promise<VoiceAnswer> {
  return request<VoiceAnswer>("/voice/ask", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ question }),
  });
}

/** Full recent search history for the signed-in farmer (newest first). */
export async function apiGetVoiceHistory(
  token: string,
  limit = 20,
): Promise<VoiceHistoryItem[]> {
  const body = await request<VoiceHistoryItem[]>(
    `/voice/history?limit=${limit}`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  return body ?? [];
}

/** The farmer's last 5 distinct questions for one-tap re-asking. */
export async function apiGetVoiceRecent(
  token: string,
  limit = 5,
): Promise<VoiceHistoryItem[]> {
  const body = await request<VoiceHistoryItem[]>(
    `/voice/recent?limit=${limit}`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  return body ?? [];
}

/** What nearby farmers are asking about most. */
export async function apiGetVoiceNearbyTrending(
  token: string,
  limit = 6,
): Promise<VoiceNearbyTrending> {
  return request<VoiceNearbyTrending>(
    `/voice/nearby-trending?limit=${limit}`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    },
  );
}
