"use client";

import { ArrowDownRight, ArrowRight, ArrowUpRight, LineChart as LineIcon, Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card } from "@/components/ui/card";
import { apiGetSoilTrend, type SoilTrend } from "@/lib/soil-client";
import { getToken } from "@/lib/use-auth";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

import type { SoilStrings } from "./soil-strings";

const SERIES: {
  key: "score" | "nitrogen" | "phosphorus" | "potassium" | "organicCarbon" | "ph" | "zinc";
  en: string;
  hi: string;
  color: string;
}[] = [
  { key: "score", en: "Score", hi: "स्कोर", color: "#059669" },
  { key: "nitrogen", en: "Nitrogen", hi: "नाइट्रोजन", color: "#0ea5e9" },
  { key: "phosphorus", en: "Phosphorus", hi: "फॉस्फोरस", color: "#8b5cf6" },
  { key: "potassium", en: "Potassium", hi: "पोटाश", color: "#f59e0b" },
  { key: "organicCarbon", en: "Organic carbon", hi: "जैविक कार्बन", color: "#16a34a" },
  { key: "ph", en: "pH", hi: "pH", color: "#e11d48" },
  { key: "zinc", en: "Zinc", hi: "जिंक", color: "#64748b" },
];

function shortDate(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { month: "short", year: "2-digit" });
}

export function SoilTrendPanel({
  t,
  lang,
  refreshKey,
}: {
  t: SoilStrings;
  lang: Lang;
  refreshKey: number;
}) {
  const [field, setField] = useState<string>("");
  const [trend, setTrend] = useState<SoilTrend | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [series, setSeries] = useState<(typeof SERIES)[number]["key"]>("score");

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    apiGetSoilTrend(token, field || null)
      .then((tr) => {
        if (cancelled) return;
        setTrend(tr);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : t.loadError);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [field, refreshKey, t.loadError]);

  const chartData = useMemo(
    () =>
      (trend?.points ?? []).map((p) => ({
        label: shortDate(p.sampleDate, lang),
        field: p.fieldName,
        value: p[series],
      })),
    [trend, series, lang],
  );

  const active = SERIES.find((s) => s.key === series) ?? SERIES[0];

  return (
    <Card className="p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <LineIcon className="h-5 w-5 text-emerald-600" />
            {t.trendTitle}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">{t.trendHint}</p>
        </div>
        {trend && trend.fields.length > 1 ? (
          <select
            value={field}
            onChange={(e) => setField(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none"
          >
            <option value="">{t.allFields}</option>
            {trend.fields.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      {error ? (
        <p className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>
      ) : null}

      {loading ? (
        <div className="flex h-56 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        </div>
      ) : !trend || trend.testCount < 2 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
          {t.trendNeedTwo}
        </p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            {SERIES.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setSeries(s.key)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-semibold transition",
                  s.key === series ? "text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
                )}
                style={s.key === series ? { backgroundColor: s.color, borderColor: s.color } : undefined}
              >
                {lang === "hi" ? s.hi : s.en}
              </button>
            ))}
          </div>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} domain={["auto", "auto"]} />
                <Tooltip
                  formatter={(v) => [v as number, lang === "hi" ? active.hi : active.en]}
                  labelFormatter={(l, payload) =>
                    `${l}${payload?.[0]?.payload?.field ? ` · ${payload[0].payload.field}` : ""}`
                  }
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={active.color}
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {trend.changes.map((c) => {
              const Icon = c.direction === "improved" ? ArrowUpRight : c.direction === "declined" ? ArrowDownRight : ArrowRight;
              const tone =
                c.direction === "improved"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : c.direction === "declined"
                    ? "border-rose-200 bg-rose-50 text-rose-700"
                    : "border-slate-200 bg-slate-50 text-slate-600";
              return (
                <li key={c.key} className={cn("rounded-2xl border p-3", tone)}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{lang === "hi" ? c.labelHi : c.label}</span>
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="mt-1 text-xs">
                    {t.first} {c.first} → {t.latest} <b>{c.latest}</b> {c.unit}
                  </p>
                  <p className="text-[11px] font-semibold">
                    {c.direction === "improved" ? t.improved : c.direction === "declined" ? t.declined : t.stable}
                    {c.changePct != null && c.direction !== "stable" ? ` (${c.changePct > 0 ? "+" : ""}${c.changePct}%)` : ""}
                  </p>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Card>
  );
}
