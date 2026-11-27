"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  Database,
  Info,
  Loader2,
  MapPin,
  Scale,
  Sparkles,
  Store,
  Trophy,
  Truck,
} from "lucide-react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Button } from "@/components/ui/button";
import {
  apiCompareMandis,
  apiGetPriceForecast,
  apiGetSellAdvice,
  type ForecastAccuracy,
  type MandiComparison,
  type PriceForecast,
  type SellAdvice,
  type SellVerdict,
} from "@/lib/forecast-client";
import { getToken } from "@/lib/use-auth";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import { formatDate, formatINR } from "./market-shared";

/* ------------------------------------------------------------------ */
/* Translations                                                        */
/* ------------------------------------------------------------------ */

const strings = {
  en: {
    open: "Price forecast & sell advisor",
    openHint: "See where prices may go, whether to hold, and which mandi pays most",
    close: "Hide forecast",
    title: "Price forecast",
    days: "days",
    loading: "Fitting forecast models...",
    retry: "Try again",
    today: "Today",
    expectedPeak: "Expected peak",
    inDays: "in {n} days",
    endOf: "After {n} days",
    accuracy: "Backtest accuracy",
    accuracyHelp: "Average error when predicting the last {n} known days",
    acc: { high: "High", medium: "Medium", low: "Low", unknown: "Not enough data" },
    source: { live: "Real mandi data", mixed: "Partly real data", reference: "Reference curve" },
    realPoints: "{r} real of {t} days",
    model: "Model",
    models: {
      linear_seasonal: "Trend + seasonal",
      holt: "Holt smoothing",
      blend: "Blend of both",
    },
    history: "Past price",
    forecast: "Forecast",
    band: "Likely range ({p}%)",
    direction: { rising: "Rising", falling: "Falling", stable: "Stable" },
    adviceTitle: "Sell or hold?",
    adviceSub: "Compares selling today with storing for up to 30 days, after storage rent, weight loss and price risk.",
    qty: "Quantity (quintal)",
    storage: "Storage rent (₹/qtl/month)",
    loss: "Storage loss (%/month)",
    calc: "Get advice",
    calculating: "Working it out...",
    verdict: { sell_now: "Sell now", hold_n_days: "Hold", sell_partially: "Sell partly" },
    sellNowValue: "Value if sold today",
    expectedGain: "Expected extra after costs",
    risk: "Chance of ending below today",
    sellQty: "Sell now",
    holdQty: "Hold",
    target: "Target price",
    scenarios: "If you hold for…",
    day: "Day",
    expPrice: "Expected",
    netPrice: "Net after storage",
    gain: "Gain / qtl",
    msp: "MSP",
    mspCheck: "check latest",
    mspBelow: "Below MSP",
    compareTitle: "Best mandi for you",
    compareSub: "Mandis ranked by what you actually take home: price minus transport cost.",
    rate: "Transport (₹/qtl/km)",
    compare: "Compare mandis",
    comparing: "Comparing...",
    market: "Mandi",
    distance: "Distance",
    price: "Price",
    transport: "Transport",
    net: "Net / qtl",
    total: "You get",
    best: "Best",
    extra: "Choosing {m} earns about {v} more than your nearest mandi.",
    refQuotes: "Illustrative reference rates",
    liveQuotes: "Live Agmarknet quotes",
    noQuotes: "No mandi quotes are available for this crop right now.",
    km: "km",
    est: "est.",
    perQtl: "/qtl",
    qtl: "qtl",
  },
  hi: {
    open: "भाव अनुमान और बिक्री सलाहकार",
    openHint: "भाव कहाँ जा सकते हैं, रोकें या बेचें, और कौन-सी मंडी सबसे ज़्यादा देती है",
    close: "अनुमान छिपाएँ",
    title: "भाव का अनुमान",
    days: "दिन",
    loading: "अनुमान मॉडल तैयार हो रहे हैं...",
    retry: "फिर से कोशिश करें",
    today: "आज",
    expectedPeak: "संभावित उच्चतम",
    inDays: "{n} दिन में",
    endOf: "{n} दिन बाद",
    accuracy: "जाँच सटीकता",
    accuracyHelp: "पिछले {n} ज्ञात दिनों का अनुमान लगाने में औसत त्रुटि",
    acc: { high: "अच्छी", medium: "मध्यम", low: "कम", unknown: "पर्याप्त डेटा नहीं" },
    source: { live: "असली मंडी डेटा", mixed: "आंशिक असली डेटा", reference: "संदर्भ वक्र" },
    realPoints: "{t} में से {r} दिन असली",
    model: "मॉडल",
    models: {
      linear_seasonal: "रुझान + मौसमी",
      holt: "होल्ट स्मूदिंग",
      blend: "दोनों का मिश्रण",
    },
    history: "पिछला भाव",
    forecast: "अनुमान",
    band: "संभावित दायरा ({p}%)",
    direction: { rising: "बढ़ रहा", falling: "घट रहा", stable: "स्थिर" },
    adviceTitle: "बेचें या रोकें?",
    adviceSub: "आज बेचने की तुलना 30 दिन तक भंडारण से करता है - भंडारण किराया, वज़न नुकसान और भाव जोखिम घटाकर।",
    qty: "मात्रा (क्विंटल)",
    storage: "भंडारण किराया (₹/क्विंटल/माह)",
    loss: "भंडारण नुकसान (%/माह)",
    calc: "सलाह लें",
    calculating: "हिसाब लगाया जा रहा है...",
    verdict: { sell_now: "अभी बेचें", hold_n_days: "रोकें", sell_partially: "कुछ बेचें" },
    sellNowValue: "आज बेचने पर मूल्य",
    expectedGain: "खर्च के बाद संभावित अतिरिक्त",
    risk: "आज से कम मिलने की संभावना",
    sellQty: "अभी बेचें",
    holdQty: "रोकें",
    target: "लक्ष्य भाव",
    scenarios: "अगर आप इतने दिन रोकें…",
    day: "दिन",
    expPrice: "अनुमानित",
    netPrice: "भंडारण के बाद शुद्ध",
    gain: "लाभ / क्विंटल",
    msp: "MSP",
    mspCheck: "नवीनतम जाँचें",
    mspBelow: "MSP से कम",
    compareTitle: "आपके लिए सबसे अच्छी मंडी",
    compareSub: "मंडियाँ इस आधार पर क्रम में हैं कि आपके हाथ में क्या आता है: भाव माइनस परिवहन खर्च।",
    rate: "परिवहन (₹/क्विंटल/किमी)",
    compare: "मंडियों की तुलना करें",
    comparing: "तुलना हो रही है...",
    market: "मंडी",
    distance: "दूरी",
    price: "भाव",
    transport: "परिवहन",
    net: "शुद्ध / क्विंटल",
    total: "आपको मिलेगा",
    best: "सबसे अच्छी",
    extra: "{m} चुनने पर नज़दीकी मंडी से लगभग {v} अधिक मिलेगा।",
    refQuotes: "उदाहरण संदर्भ भाव",
    liveQuotes: "लाइव Agmarknet भाव",
    noQuotes: "इस फसल के लिए अभी कोई मंडी भाव उपलब्ध नहीं है।",
    km: "किमी",
    est: "अनुमान",
    perQtl: "/क्विंटल",
    qtl: "क्विंटल",
  },
} as const;

type Strings = (typeof strings)[Lang];

function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}

const accuracyTone: Record<ForecastAccuracy, string> = {
  high: "border-emerald-200 bg-emerald-50 text-emerald-700",
  medium: "border-amber-200 bg-amber-50 text-amber-700",
  low: "border-rose-200 bg-rose-50 text-rose-700",
  unknown: "border-slate-200 bg-slate-50 text-slate-600",
};

const verdictTone: Record<SellVerdict, string> = {
  sell_now: "border-emerald-300 bg-emerald-50",
  hold_n_days: "border-amber-300 bg-amber-50",
  sell_partially: "border-sky-300 bg-sky-50",
};

const verdictChip: Record<SellVerdict, string> = {
  sell_now: "bg-emerald-600 text-white",
  hold_n_days: "bg-amber-500 text-white",
  sell_partially: "bg-sky-600 text-white",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100";

/* ------------------------------------------------------------------ */
/* Panel                                                               */
/* ------------------------------------------------------------------ */

interface PriceForecastPanelProps {
  crop: string;
  lang: Lang;
}

/**
 * Collapsible "price forecast & sell advisor" section for one crop. Loads
 * lazily on first open so a market board with several crops does not fire a
 * forecast request per card.
 */
export function PriceForecastPanel({ crop, lang }: PriceForecastPanelProps) {
  const t = strings[lang];
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/40">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left"
        aria-expanded={open}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
          <Sparkles className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-900">
            {open ? t.close : t.open}
          </span>
          {!open ? (
            <span className="block text-xs text-slate-500">{t.openHint}</span>
          ) : null}
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-slate-500" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-500" />
        )}
      </button>
      {open ? (
        <div className="space-y-4 border-t border-emerald-100 p-3 sm:p-4">
          <ForecastSection crop={crop} lang={lang} t={t} />
          <SellAdvisor crop={crop} lang={lang} t={t} />
          <MandiCompare crop={crop} lang={lang} t={t} />
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Forecast chart                                                      */
/* ------------------------------------------------------------------ */

function ForecastSection({ crop, lang, t }: { crop: string; lang: Lang; t: Strings }) {
  const [days, setDays] = useState(14);
  const [data, setData] = useState<PriceForecast | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      setData(await apiGetPriceForecast(token, crop, days));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [crop, days]);

  useEffect(() => {
    void load();
  }, [load]);

  // History (last 45 days) + forecast. The last history point seeds the
  // forecast line and a zero-width band so the two series join smoothly.
  const chartData: {
    label: string;
    history: number | null;
    forecast: number | null;
    lower: number | null;
    band: number | null;
  }[] = [];
  if (data) {
    const past = data.history.slice(-45);
    past.forEach((p, i) => {
      const last = i === past.length - 1;
      chartData.push({
        label: p.label,
        history: p.price,
        forecast: last ? p.price : null,
        lower: last ? p.price : null,
        band: last ? 0 : null,
      });
    });
    data.forecast.forEach((p) => {
      chartData.push({
        label: p.label,
        history: null,
        forecast: p.price,
        lower: p.lower,
        band: p.upper - p.lower,
      });
    });
  }
  const todayLabel = data?.history[data.history.length - 1]?.label;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-900">{t.title}</p>
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
          {[7, 14, 30].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={cn(
                "rounded-lg px-3 py-1 text-xs font-semibold transition",
                days === d ? "bg-emerald-600 text-white shadow-sm" : "text-slate-600 hover:bg-white",
              )}
            >
              {d} {t.days}
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <div className="flex h-64 items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
          {t.loading}
        </div>
      ) : error && !data ? (
        <div className="flex h-40 flex-col items-center justify-center gap-3 text-center">
          <p className="text-sm text-rose-600">{error}</p>
          <Button variant="secondary" onClick={() => void load()} className="px-4 py-2">
            {t.retry}
          </Button>
        </div>
      ) : data ? (
        <div className={cn("transition-opacity", loading && "opacity-60")}>
          {/* KPIs */}
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Kpi label={t.today} value={formatINR(data.currentPrice)} sub={formatDate(data.asOf, lang)} />
            <Kpi
              label={t.expectedPeak}
              value={formatINR(data.peakPrice)}
              sub={`${fill(t.inDays, { n: data.peakInDays })} · ${data.expectedChangePct > 0 ? "+" : ""}${data.expectedChangePct}%`}
              tone={data.expectedChangePct > 0 ? "text-emerald-700" : "text-slate-900"}
            />
            <Kpi
              label={fill(t.endOf, { n: data.horizonDays })}
              value={formatINR(data.endPrice)}
              sub={`${t.direction[data.direction]} · ${data.endChangePct > 0 ? "+" : ""}${data.endChangePct}%`}
              tone={
                data.endChangePct > 0
                  ? "text-emerald-700"
                  : data.endChangePct < 0
                    ? "text-rose-700"
                    : "text-slate-900"
              }
            />
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5" title={fill(t.accuracyHelp, { n: data.backtestDays })}>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{t.accuracy}</p>
              <span
                className={cn(
                  "mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold",
                  accuracyTone[data.accuracy],
                )}
              >
                <BadgeCheck className="h-3 w-3" />
                {t.acc[data.accuracy]}
                {data.backtestMapePct !== null ? ` · ±${data.backtestMapePct}%` : ""}
              </span>
              <p className="mt-1 text-[10px] leading-tight text-slate-500">
                {fill(t.accuracyHelp, { n: data.backtestDays })}
              </p>
            </div>
          </div>

          {/* Chart */}
          <div className="mt-4 h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10 }}
                  interval="preserveStartEnd"
                  minTickGap={24}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11 }}
                  width={56}
                  domain={["auto", "auto"]}
                  tickFormatter={(v) => `₹${v}`}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 14, border: "1px solid #e2e8f0" }}
                  formatter={(value, name, item) => {
                    if (item?.dataKey === "band" && item.payload) {
                      const lo = Number(item.payload.lower);
                      return [`${formatINR(lo)} – ${formatINR(lo + Number(value))}`, String(name)];
                    }
                    return [typeof value === "number" ? formatINR(value) : String(value), String(name)];
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {todayLabel ? (
                  <ReferenceLine x={todayLabel} stroke="#94a3b8" strokeDasharray="3 3" label={{ value: t.today, fontSize: 10, fill: "#64748b", position: "top" }} />
                ) : null}
                <Area dataKey="lower" stackId="band" stroke="none" fill="none" legendType="none" connectNulls={false} isAnimationActive={false} />
                <Area
                  dataKey="band"
                  stackId="band"
                  stroke="none"
                  fill="#f59e0b"
                  fillOpacity={0.18}
                  name={fill(t.band, { p: data.bandLevelPct })}
                  isAnimationActive={false}
                />
                <Line type="monotone" dataKey="history" name={t.history} stroke="#16a34a" strokeWidth={2.5} dot={false} connectNulls={false} />
                <Line
                  type="monotone"
                  dataKey="forecast"
                  name={t.forecast}
                  stroke="#d97706"
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                  dot={false}
                  connectNulls={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* Data quality */}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold",
                data.source === "live"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : data.source === "mixed"
                    ? "border-amber-200 bg-amber-50 text-amber-700"
                    : "border-slate-200 bg-slate-50 text-slate-600",
              )}
            >
              <Database className="h-3 w-3" />
              {t.source[data.source]}
            </span>
            <span className="text-slate-500">
              {fill(t.realPoints, { r: data.realPoints, t: data.totalPoints })}
            </span>
            <span className="text-slate-500">
              · {t.model}: {t.models[data.model]}
            </span>
          </div>
          <ul className="mt-2 space-y-1">
            {data.notes.map((n, i) => (
              <li key={i} className="flex gap-1.5 text-xs leading-5 text-slate-600">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                {n[lang]}
              </li>
            ))}
          </ul>
          <p className="mt-2 flex gap-1.5 rounded-xl bg-amber-50 p-2 text-xs leading-5 text-amber-800">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {data.disclaimer[lang]}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function Kpi({
  label,
  value,
  sub,
  tone = "text-slate-900",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className={cn("mt-0.5 text-base font-bold", tone)}>{value}</p>
      {sub ? <p className="text-[11px] text-slate-500">{sub}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sell-or-hold                                                        */
/* ------------------------------------------------------------------ */

function SellAdvisor({ crop, lang, t }: { crop: string; lang: Lang; t: Strings }) {
  const [qty, setQty] = useState("20");
  const [storage, setStorage] = useState("12");
  const [loss, setLoss] = useState("0.5");
  const [advice, setAdvice] = useState<SellAdvice | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    const token = getToken();
    if (!token) return;
    const q = Number(qty);
    const s = Number(storage);
    const l = Number(loss);
    if (!(q > 0) || !(s >= 0) || !(l >= 0)) {
      setError(lang === "hi" ? "कृपया सही मात्रा और खर्च भरें।" : "Please enter a valid quantity and costs.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      setAdvice(
        await apiGetSellAdvice(token, {
          crop,
          quantityQtl: q,
          storageCostPerQtlMonth: s,
          storageLossPctMonth: l,
          horizonDays: 30,
        }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-center gap-2">
        <Scale className="h-4 w-4 text-emerald-600" />
        <p className="text-sm font-semibold text-slate-900">{t.adviceTitle}</p>
      </div>
      <p className="mt-0.5 text-xs text-slate-500">{t.adviceSub}</p>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
        <label className="text-xs font-medium text-slate-600">
          {t.qty}
          <input type="number" min={0.1} step="0.1" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} className={cn(inputClass, "mt-1")} />
        </label>
        <label className="text-xs font-medium text-slate-600">
          {t.storage}
          <input type="number" min={0} step="1" inputMode="decimal" value={storage} onChange={(e) => setStorage(e.target.value)} className={cn(inputClass, "mt-1")} />
        </label>
        <label className="text-xs font-medium text-slate-600">
          {t.loss}
          <input type="number" min={0} max={10} step="0.1" inputMode="decimal" value={loss} onChange={(e) => setLoss(e.target.value)} className={cn(inputClass, "mt-1")} />
        </label>
        <div className="flex items-end">
          <Button onClick={() => void run()} disabled={busy} className="w-full py-2">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {busy ? t.calculating : t.calc}
          </Button>
        </div>
      </div>
      {error ? <p className="mt-2 text-sm text-rose-600">{error}</p> : null}

      {advice ? (
        <div className={cn("mt-4 rounded-2xl border p-4", verdictTone[advice.verdict])}>
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn("rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide", verdictChip[advice.verdict])}>
              {t.verdict[advice.verdict]}
            </span>
            <p className="text-base font-semibold text-slate-900">{advice.headline[lang]}</p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Kpi label={t.sellNowValue} value={formatINR(Math.round(advice.sellNowValue))} sub={`${advice.quantityQtl} ${t.qtl} × ${formatINR(advice.currentPrice)}`} />
            {advice.verdict !== "sell_now" ? (
              <>
                <Kpi
                  label={t.expectedGain}
                  value={formatINR(Math.round(advice.expectedGainTotal))}
                  sub={`${formatINR(Math.round(advice.expectedGainPerQtl))}${t.perQtl}`}
                  tone="text-emerald-700"
                />
                <Kpi label={t.target} value={formatINR(advice.targetPrice)} sub={fill(t.inDays, { n: advice.holdDays })} />
                <Kpi label={t.risk} value={`${advice.riskOfLossPct}%`} tone={advice.riskOfLossPct > 30 ? "text-rose-700" : "text-slate-900"} />
              </>
            ) : null}
          </div>

          {advice.verdict === "sell_partially" ? (
            <p className="mt-3 text-sm font-medium text-slate-800">
              {t.sellQty}: {advice.sellNowQty} {t.qtl} · {t.holdQty}: {advice.holdQty} {t.qtl}
            </p>
          ) : null}

          <ul className="mt-3 space-y-1.5">
            {advice.reasons.map((r, i) => (
              <li key={i} className="flex gap-2 text-sm leading-6 text-slate-700">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                {r[lang]}
              </li>
            ))}
          </ul>

          {advice.msp ? (
            <p className="mt-3 inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-white/70 px-3 py-1.5 text-xs text-slate-700">
              <strong>{t.msp}:</strong> {formatINR(advice.msp.msp)}
              {t.perQtl} ({advice.msp.season}, {t.mspCheck})
              {advice.belowMsp ? (
                <span className="rounded-full bg-rose-100 px-2 py-0.5 font-semibold text-rose-700">{t.mspBelow}</span>
              ) : null}
            </p>
          ) : null}

          {advice.scenarios.length > 0 ? (
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <p className="px-3 pt-2 text-xs font-semibold text-slate-600">{t.scenarios}</p>
              <table className="w-full min-w-[420px] text-left text-xs">
                <thead className="text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-semibold">{t.day}</th>
                    <th className="px-3 py-2 text-right font-semibold">{t.expPrice}</th>
                    <th className="px-3 py-2 text-right font-semibold">{t.netPrice}</th>
                    <th className="px-3 py-2 text-right font-semibold">{t.gain}</th>
                    <th className="px-3 py-2 text-right font-semibold">{t.risk}</th>
                  </tr>
                </thead>
                <tbody>
                  {advice.scenarios.map((s) => (
                    <tr key={s.days} className={cn("border-t border-slate-100", s.days === advice.holdDays && "bg-amber-50")}>
                      <td className="px-3 py-1.5 font-medium text-slate-800">
                        {s.days} · {formatDate(s.date, lang)}
                      </td>
                      <td className="px-3 py-1.5 text-right">{formatINR(s.expectedPrice)}</td>
                      <td className="px-3 py-1.5 text-right">{formatINR(Math.round(s.netPerQtl))}</td>
                      <td className={cn("px-3 py-1.5 text-right font-semibold", s.gainPerQtl >= 0 ? "text-emerald-700" : "text-rose-700")}>
                        {s.gainPerQtl >= 0 ? "+" : "−"}
                        {formatINR(Math.abs(Math.round(s.gainPerQtl)))}
                      </td>
                      <td className="px-3 py-1.5 text-right text-slate-600">{s.probBelowTodayPct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          <p className="mt-3 text-[11px] leading-4 text-slate-500">{advice.disclaimer[lang]}</p>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Mandi comparison                                                    */
/* ------------------------------------------------------------------ */

function MandiCompare({ crop, lang, t }: { crop: string; lang: Lang; t: Strings }) {
  const [qty, setQty] = useState("20");
  const [rate, setRate] = useState("2");
  const [data, setData] = useState<MandiComparison | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    const token = getToken();
    if (!token) return;
    const q = Number(qty);
    const r = Number(rate);
    if (!(q > 0) || !(r >= 0)) {
      setError(lang === "hi" ? "कृपया सही मात्रा और दर भरें।" : "Please enter a valid quantity and rate.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      setData(await apiCompareMandis(token, crop, q, r));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-center gap-2">
        <Store className="h-4 w-4 text-emerald-600" />
        <p className="text-sm font-semibold text-slate-900">{t.compareTitle}</p>
      </div>
      <p className="mt-0.5 text-xs text-slate-500">{t.compareSub}</p>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="text-xs font-medium text-slate-600">
          {t.qty}
          <input type="number" min={0.1} step="0.1" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} className={cn(inputClass, "mt-1")} />
        </label>
        <label className="text-xs font-medium text-slate-600">
          {t.rate}
          <input type="number" min={0} step="0.1" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} className={cn(inputClass, "mt-1")} />
        </label>
        <div className="flex items-end">
          <Button variant="secondary" onClick={() => void run()} disabled={busy} className="w-full py-2">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Truck className="h-4 w-4" />}
            {busy ? t.comparing : t.compare}
          </Button>
        </div>
      </div>
      {error ? <p className="mt-2 text-sm text-rose-600">{error}</p> : null}

      {data ? (
        <div className="mt-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 font-semibold",
                data.source === "agmarknet"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-slate-50 text-slate-600",
              )}
            >
              {data.source === "agmarknet" ? t.liveQuotes : t.refQuotes}
            </span>
            {data.origin ? (
              <span className="inline-flex items-center gap-1 text-slate-500">
                <MapPin className="h-3 w-3" />
                {data.origin}
              </span>
            ) : null}
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-600">{data.methodNote[lang]}</p>

          {data.quotes.length === 0 ? (
            <p className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">{t.noQuotes}</p>
          ) : (
            <>
              {data.bestMarket && data.extraVsNearestTotal > 0 ? (
                <p className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 p-2.5 text-sm font-medium text-emerald-800">
                  <Trophy className="h-4 w-4 shrink-0" />
                  {fill(t.extra, { m: data.bestMarket, v: formatINR(Math.round(data.extraVsNearestTotal)) })}
                </p>
              ) : null}
              <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-3 py-2 font-semibold">#</th>
                      <th className="px-3 py-2 font-semibold">{t.market}</th>
                      <th className="px-3 py-2 text-right font-semibold">{t.distance}</th>
                      <th className="px-3 py-2 text-right font-semibold">{t.price}</th>
                      <th className="px-3 py-2 text-right font-semibold">{t.transport}</th>
                      <th className="px-3 py-2 text-right font-semibold">{t.net}</th>
                      <th className="px-3 py-2 text-right font-semibold">{t.total}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.quotes.map((q) => (
                      <tr
                        key={`${q.market}-${q.district}-${q.rank}`}
                        className={cn("border-t border-slate-100", q.isBest ? "bg-emerald-50" : "hover:bg-slate-50")}
                      >
                        <td className="px-3 py-2 text-slate-500">{q.rank}</td>
                        <td className="px-3 py-2">
                          <p className="flex items-center gap-1.5 font-medium text-slate-800">
                            {q.market}
                            {q.isBest ? (
                              <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                                {t.best}
                              </span>
                            ) : null}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {q.district}, {q.state}
                          </p>
                        </td>
                        <td className="px-3 py-2 text-right text-slate-600">
                          {q.distanceKm === null ? "—" : `${Math.round(q.distanceKm)} ${t.km}`}
                          {q.distanceMethod === "estimate" ? (
                            <span className="block text-[10px] text-slate-400">{t.est}</span>
                          ) : null}
                        </td>
                        <td className="px-3 py-2 text-right text-slate-700">{formatINR(q.modalPrice)}</td>
                        <td className="px-3 py-2 text-right text-rose-600">
                          {q.transportCostPerQtl > 0 ? `−${formatINR(Math.round(q.transportCostPerQtl))}` : "—"}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-slate-900">{formatINR(Math.round(q.netPricePerQtl))}</td>
                        <td className="px-3 py-2 text-right font-semibold text-emerald-700">{formatINR(Math.round(q.netTotal))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
