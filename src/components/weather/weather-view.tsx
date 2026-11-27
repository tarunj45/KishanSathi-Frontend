"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CloudRain,
  Droplets,
  Leaf,
  MapPin,
  RefreshCw,
  Snowflake,
  Sprout,
  Sun,
  ThermometerSun,
  Wind,
} from "lucide-react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { apiGetWeather, type WeatherData } from "@/lib/auth-client";
import { getToken } from "@/lib/use-auth";
import { useLanguage } from "@/lib/use-language";
import {
  deriveActionWindows,
  deriveImportantDates,
  formatDateLabel,
  localizedDay,
  toChartSeries,
  type ImportantDate,
  type ImportantDateKind,
} from "@/lib/weather-intelligence";
import { cn } from "@/lib/utils";

const strings = {
  en: {
    eyebrow: "Weather intelligence",
    title: "Plan your farm around the weather",
    subtitle:
      "Live conditions, dated forecasts, and the important dates you must act on.",
    loading: "Loading live weather...",
    unavailable:
      "Live weather is unavailable right now. Please try again later.",
    refresh: "Refresh",
    updated: "Updated",
    metrics: "Current conditions",
    temperature: "Temperature",
    feelsLike: "Feels like",
    humidity: "Humidity",
    wind: "Wind",
    soil: "Soil moisture",
    rain48: "Rain next 48h",
    importantDates: "Important dates to plan around",
    importantEmpty:
      "No high-impact weather events in the forecast. Conditions look steady.",
    trend: "Temperature & rain outlook",
    tempMax: "Max °C",
    tempMin: "Min °C",
    rainChance: "Rain chance %",
    forecastTitle: "Dated forecast",
    windows: "Farm action windows",
    advisories: "Field advisories",
    advisoriesEmpty: "No advisories at the moment. Keep monitoring conditions.",
    high: "High",
    medium: "Medium",
    low: "Low",
    good: "Good",
    caution: "Caution",
    avoid: "Avoid",
  },
  hi: {
    eyebrow: "मौसम जानकारी",
    title: "मौसम के अनुसार अपने खेत की योजना बनाएं",
    subtitle:
      "लाइव मौसम, तारीखों सहित पूर्वानुमान, और वे महत्वपूर्ण तिथियाँ जिन पर कार्य करना है।",
    loading: "लाइव मौसम लोड हो रहा है...",
    unavailable: "अभी लाइव मौसम उपलब्ध नहीं है। कृपया बाद में पुनः प्रयास करें।",
    refresh: "ताज़ा करें",
    updated: "अपडेट",
    metrics: "वर्तमान स्थिति",
    temperature: "तापमान",
    feelsLike: "अनुभव",
    humidity: "आर्द्रता",
    wind: "हवा",
    soil: "मिट्टी की नमी",
    rain48: "अगले 48घं वर्षा",
    importantDates: "योजना हेतु महत्वपूर्ण तिथियाँ",
    importantEmpty:
      "पूर्वानुमान में कोई बड़ा मौसम प्रभाव नहीं। स्थिति स्थिर दिख रही है।",
    trend: "तापमान और वर्षा पूर्वानुमान",
    tempMax: "अधिकतम °C",
    tempMin: "न्यूनतम °C",
    rainChance: "वर्षा संभावना %",
    forecastTitle: "तारीखों सहित पूर्वानुमान",
    windows: "खेत कार्य समय",
    advisories: "खेत सलाह",
    advisoriesEmpty: "इस समय कोई सलाह नहीं। मौसम पर नज़र रखें।",
    high: "उच्च",
    medium: "मध्यम",
    low: "कम",
    good: "अच्छा",
    caution: "सावधानी",
    avoid: "टालें",
  },
} as const;

const kindIcon: Record<ImportantDateKind, typeof CloudRain> = {
  rain: CloudRain,
  heat: ThermometerSun,
  cold: Snowflake,
  wind: Wind,
  spray: Sprout,
  harvest: Leaf,
  irrigation: Droplets,
};

const severityTone: Record<
  ImportantDate["severity"],
  { chip: string; ring: string; icon: string }
> = {
  high: {
    chip: "bg-rose-100 text-rose-700 border-rose-200",
    ring: "border-rose-200 bg-rose-50",
    icon: "text-rose-600",
  },
  medium: {
    chip: "bg-amber-100 text-amber-700 border-amber-200",
    ring: "border-amber-200 bg-amber-50",
    icon: "text-amber-600",
  },
  low: {
    chip: "bg-emerald-100 text-emerald-700 border-emerald-200",
    ring: "border-emerald-200 bg-emerald-50",
    icon: "text-emerald-600",
  },
};

const statusTone = {
  good: "border-emerald-200 bg-emerald-50 text-emerald-800",
  caution: "border-amber-200 bg-amber-50 text-amber-800",
  avoid: "border-rose-200 bg-rose-50 text-rose-800",
} as const;

// Cache weather data for 5 minutes so repeated clicks / re-mounts / page
// reloads reuse the last result instead of hitting the API every time.
const WEATHER_CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const WEATHER_CACHE_KEY = "kisansathi.weather.cache.v1";

const weatherCache: {
  data: WeatherData | null;
  fetchedAt: number;
  inFlight: Promise<WeatherData> | null;
} = {
  data: null,
  fetchedAt: 0,
  inFlight: null,
};

// Rehydrate from localStorage so the 5-minute window survives full page
// reloads and navigations, not just in-memory re-mounts.
function loadCacheFromStorage() {
  if (typeof window === "undefined") return;
  if (weatherCache.data !== null) return;
  try {
    const raw = window.localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as {
      data: WeatherData;
      fetchedAt: number;
    };
    if (parsed && parsed.data && typeof parsed.fetchedAt === "number") {
      weatherCache.data = parsed.data;
      weatherCache.fetchedAt = parsed.fetchedAt;
    }
  } catch {
    // Ignore corrupt cache entries.
  }
}

function persistCache() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      WEATHER_CACHE_KEY,
      JSON.stringify({
        data: weatherCache.data,
        fetchedAt: weatherCache.fetchedAt,
      }),
    );
  } catch {
    // Storage may be full or unavailable; cache falls back to in-memory only.
  }
}

// A response is "usable" only when it carries real current conditions. This
// prevents an empty/failed backend response (all-null fields) from poisoning
// the cache and being shown as though it were valid data.
function isUsableWeather(data: WeatherData | null): data is WeatherData {
  if (!data) return false;
  const c = data.current;
  return (
    c.temperature !== null ||
    c.humidity !== null ||
    c.windSpeed !== null ||
    c.soilMoisture !== null ||
    (data.forecast?.length ?? 0) > 0
  );
}

// True when we hold any usable cached data at all, regardless of age. Used to
// decide whether we can show something instantly on open.
function hasCachedWeather() {
  loadCacheFromStorage();
  return isUsableWeather(weatherCache.data);
}

// True when the usable cached data is still within the 5-minute window.
function isCacheFresh() {
  loadCacheFromStorage();
  return (
    isUsableWeather(weatherCache.data) &&
    Date.now() - weatherCache.fetchedAt < WEATHER_CACHE_TTL
  );
}

/**
 * Returns cached weather when it is still fresh (< 5 min old), otherwise
 * fetches new data. Concurrent callers share the same in-flight request.
 * Pass `force` to bypass the freshness check.
 *
 * Only usable (non-empty) responses update the cache — a failed/empty fetch
 * leaves the previous good data intact.
 */
function loadWeather(token: string, force = false): Promise<WeatherData> {
  if (!force && isCacheFresh()) {
    return Promise.resolve(weatherCache.data as WeatherData);
  }
  if (weatherCache.inFlight) {
    return weatherCache.inFlight;
  }
  const request = apiGetWeather(token)
    .then((res) => {
      if (isUsableWeather(res)) {
        weatherCache.data = res;
        weatherCache.fetchedAt = Date.now();
        persistCache();
      }
      return res;
    })
    .finally(() => {
      weatherCache.inFlight = null;
    });
  weatherCache.inFlight = request;
  return request;
}

export function WeatherView() {
  const { lang } = useLanguage();
  const t = strings[lang];
  // Note: state starts empty to keep the server and first client render in
  // sync (avoids hydration mismatch). The effect below immediately hydrates
  // from the persisted cache when it is still fresh.
  const [data, setData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      setError(t.unavailable);
      return;
    }

    const force = reloadKey > 0;

    // On open (not a forced refresh): show the last cached data instantly if
    // we have any usable data at all, even if it is older than 5 minutes.
    // This gives an immediate, non-blocking view of "the last refreshed data".
    if (!force && hasCachedWeather()) {
      setData(weatherCache.data);
      setUpdatedAt(new Date(weatherCache.fetchedAt));
      setLoading(false);

      // If that cached data is still within the 5-minute window, we are done —
      // no network call. Otherwise refresh silently in the background and swap
      // in the new data when it arrives (no loading spinner, no flicker).
      if (isCacheFresh()) {
        return;
      }

      let active = true;
      loadWeather(token, true)
        .then((res) => {
          if (active && isUsableWeather(res)) {
            setData(res);
            setUpdatedAt(new Date(weatherCache.fetchedAt));
          }
        })
        .catch(() => {
          // Keep showing the last good data if the refresh fails.
        });
      return () => {
        active = false;
      };
    }

    // No cached data yet (or a forced refresh): fetch with a visible loader.
    let active = true;
    setLoading(true);
    setError(null);
    loadWeather(token, force)
      .then((res) => {
        if (!active) return;
        setData(res);
        setUpdatedAt(new Date(weatherCache.fetchedAt));
      })
      .catch(
        (err: unknown) =>
          active &&
          setError(err instanceof Error ? err.message : t.unavailable),
      )
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);

  // Auto-refresh every 5 minutes while the page stays open. The data on screen
  // stays put until fresh data arrives, so the user always sees the last
  // refreshed values in between updates.
  useEffect(() => {
    const interval = setInterval(() => {
      const token = getToken();
      if (!token) return;
      loadWeather(token, true)
        .then((res) => {
          if (isUsableWeather(res)) {
            setData(res);
            setUpdatedAt(new Date(weatherCache.fetchedAt));
          }
        })
        .catch(() => {
          // Ignore — keep the last good data until the next tick succeeds.
        });
    }, WEATHER_CACHE_TTL);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    // Manual refresh always fetches fresh data (bypasses the 5-minute window).
    setReloadKey((k) => k + 1);
  };

  const current = data?.current;
  const importantDates = useMemo(() => deriveImportantDates(data), [data]);
  const actionWindows = useMemo(() => deriveActionWindows(data), [data]);
  const chartSeries = useMemo(
    () => toChartSeries(data?.forecast ?? []),
    [data],
  );

  const metrics = current
    ? [
        {
          label: t.temperature,
          value:
            current.temperature !== null
              ? `${Math.round(current.temperature)}°C`
              : "—",
          icon: ThermometerSun,
          tint: "text-amber-600",
        },
        {
          label: t.humidity,
          value: current.humidity !== null ? `${current.humidity}%` : "—",
          icon: Droplets,
          tint: "text-sky-600",
        },
        {
          label: t.wind,
          value:
            current.windSpeed !== null
              ? `${Math.round(current.windSpeed)} km/h`
              : "—",
          icon: Wind,
          tint: "text-slate-600",
        },
        {
          label: t.soil,
          value:
            current.soilMoisture !== null ? `${current.soilMoisture}%` : "—",
          icon: Sprout,
          tint: "text-emerald-600",
        },
        {
          label: t.rain48,
          value: `${current.rainNext48h} mm`,
          icon: CloudRain,
          tint: "text-indigo-600",
        },
      ]
    : [];

  const severityLabel: Record<ImportantDate["severity"], string> = {
    high: t.high,
    medium: t.medium,
    low: t.low,
  };
  const statusLabel = { good: t.good, caution: t.caution, avoid: t.avoid };

  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-6">
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <Badge>{t.eyebrow}</Badge>
            <h1 className="mt-3 text-3xl font-semibold text-slate-900 sm:text-4xl">
              {t.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              {t.subtitle}
            </p>
            {data ? (
              <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-slate-600">
                <MapPin className="h-4 w-4 text-emerald-600" />
                {data.location} · {current?.condition}
              </p>
            ) : null}
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <Button
              variant="secondary"
              onClick={handleRefresh}
              disabled={loading}
            >
              <RefreshCw
                className={cn("h-4 w-4", loading && "animate-spin")}
              />
              {t.refresh}
            </Button>
            {updatedAt ? (
              <span className="text-xs text-slate-400">
                {t.updated}{" "}
                {updatedAt.toLocaleTimeString(lang === "hi" ? "hi-IN" : "en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            ) : null}
          </div>
        </div>
      </Card>

      {loading ? (
        <Card className="p-8 text-center text-sm text-slate-500">
          {t.loading}
        </Card>
      ) : error && !data ? (
        <Card className="p-8 text-center text-sm text-rose-600">{error}</Card>
      ) : (
        <>
          {/* Current conditions */}
          <div>
            <p className="mb-3 text-sm font-semibold text-emerald-700">
              {t.metrics}
            </p>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {metrics.map((m) => {
                const Icon = m.icon;
                return (
                  <Card key={m.label} className="p-5">
                    <Icon className={cn("h-5 w-5", m.tint)} />
                    <p className="mt-3 text-2xl font-bold text-slate-900">
                      {m.value}
                    </p>
                    <p className="text-sm text-slate-500">{m.label}</p>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Important dates */}
          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-emerald-600" />
              <p className="text-sm font-semibold text-emerald-700">
                {t.importantDates}
              </p>
            </div>
            {importantDates.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                {t.importantEmpty}
              </p>
            ) : (
              <ol className="mt-5 space-y-3">
                {importantDates.map((d, index) => {
                  const Icon = kindIcon[d.kind];
                  const tone = severityTone[d.severity];
                  return (
                    <li
                      key={`${d.kind}-${d.date}-${index}`}
                      className={cn(
                        "flex gap-4 rounded-2xl border p-4",
                        tone.ring,
                      )}
                    >
                      <div className="flex flex-col items-center">
                        <span
                          className={cn(
                            "inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white shadow-sm",
                            tone.icon,
                          )}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {d.title[lang]}
                          </span>
                          <span
                            className={cn(
                              "rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                              tone.chip,
                            )}
                          >
                            {severityLabel[d.severity]}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                            <CalendarDays className="h-3 w-3" />
                            {localizedDay(d.day, lang)}
                            {d.date ? `, ${formatDateLabel(d.date, lang)}` : ""}
                          </span>
                        </div>
                        <p className="mt-1 text-sm leading-6 text-slate-700">
                          {d.detail[lang]}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </Card>

          {/* Trend chart */}
          {chartSeries.length > 0 ? (
            <Card className="p-5 sm:p-6">
              <p className="text-sm font-semibold text-emerald-700">
                {t.trend}
              </p>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chartSeries}>
                    <defs>
                      <linearGradient id="rainFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis
                      yAxisId="temp"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 12 }}
                      width={32}
                    />
                    <YAxis
                      yAxisId="rain"
                      orientation="right"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 12 }}
                      width={32}
                      domain={[0, 100]}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 16,
                        border: "1px solid #e2e8f0",
                      }}
                    />
                    <Legend />
                    <Bar
                      yAxisId="rain"
                      dataKey="rainChance"
                      name={t.rainChance}
                      fill="url(#rainFill)"
                      stroke="#0ea5e9"
                      radius={[8, 8, 0, 0]}
                      barSize={22}
                    />
                    <Area
                      yAxisId="temp"
                      type="monotone"
                      dataKey="tempMax"
                      name={t.tempMax}
                      stroke="#f97316"
                      fill="none"
                      strokeWidth={2}
                    />
                    <Area
                      yAxisId="temp"
                      type="monotone"
                      dataKey="tempMin"
                      name={t.tempMin}
                      stroke="#16a34a"
                      fill="none"
                      strokeWidth={2}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </Card>
          ) : null}

          {/* Dated forecast */}
          <Card className="p-5 sm:p-6">
            <p className="text-sm font-semibold text-emerald-700">
              {t.forecastTitle}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {(data?.forecast ?? []).map((f) => (
                <div
                  key={f.date || f.day}
                  className="rounded-2xl border border-slate-200 bg-white p-3 text-center"
                >
                  <p className="text-xs font-semibold text-slate-900">
                    {localizedDay(f.day, lang)}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {formatDateLabel(f.date, lang)}
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-800">
                    {f.tempMax !== null ? `${f.tempMax}°` : "—"}
                    <span className="text-xs font-normal text-slate-400">
                      {f.tempMin !== null ? ` / ${f.tempMin}°` : ""}
                    </span>
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-sky-600">
                    <CloudRain className="h-3 w-3" />
                    {f.rainChance}%
                  </p>
                  <p className="mt-1 truncate text-[11px] leading-4 text-slate-500">
                    {f.condition}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          {/* Action windows */}
          {actionWindows.length > 0 ? (
            <div>
              <p className="mb-3 text-sm font-semibold text-emerald-700">
                {t.windows}
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                {actionWindows.map((w) => {
                  const Icon = kindIcon[w.kind];
                  return (
                    <Card key={w.kind} className="p-5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                          <Icon className="h-4 w-4 text-emerald-600" />
                          {w.label[lang]}
                        </span>
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                            statusTone[w.status],
                          )}
                        >
                          {statusLabel[w.status]}
                        </span>
                      </div>
                      <p className="mt-3 text-sm font-semibold text-slate-800">
                        {w.window[lang]}
                      </p>
                      <p className="mt-1 text-sm leading-6 text-slate-600">
                        {w.recommendation[lang]}
                      </p>
                    </Card>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Advisories */}
          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Sun className="h-5 w-5 text-amber-500" />
              <p className="text-sm font-semibold text-emerald-700">
                {t.advisories}
              </p>
            </div>
            <div className="mt-4 space-y-3">
              {(data?.advisories ?? []).length === 0 ? (
                <p className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                  {t.advisoriesEmpty}
                </p>
              ) : (
                (data?.advisories ?? []).map((a) => (
                  <div
                    key={a}
                    className="flex gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                    {a}
                  </div>
                ))
              )}
            </div>
          </Card>
        </>
      )}
    </section>
  );
}
