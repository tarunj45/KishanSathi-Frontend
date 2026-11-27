"use client";

import { CalendarClock, Lightbulb, MapPin, Store, X } from "lucide-react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card } from "@/components/ui/card";
import type { MarketCrop } from "@/lib/auth-client";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import {
  formatDate,
  formatINR,
  marketLabels,
  recLabel,
  recTone,
  trendMeta,
} from "./market-shared";
import { PriceForecastPanel } from "./price-forecast";

interface CropDetailProps {
  crop: MarketCrop;
  lang: Lang;
  highlight?: boolean;
  removable?: boolean;
  onRemove?: () => void;
}

/**
 * Full rate card for one crop: today's modal / min / max, 30-day + last-year
 * stats, a 30-day price chart (min–max band + modal line vs last year), a clear
 * sell/hold/wait recommendation, a collapsible price forecast / sell-or-hold
 * advisor / mandi comparison, and a real mandi-wise breakdown table.
 */
export function CropDetail({
  crop,
  lang,
  highlight = false,
  removable = false,
  onRemove,
}: CropDetailProps) {
  const t = marketLabels[lang];
  const tone = recTone[crop.recommendation];
  const trend = trendMeta[crop.trend];
  const TrendIcon = trend.icon;
  const isLive = crop.source === "agmarknet";

  // 30-day series with a min–max band + modal line, plus last-year modal.
  const chartData = crop.history.map((point, i) => ({
    label: point.label,
    min: point.minPrice ?? point.price,
    band: (point.maxPrice ?? point.price) - (point.minPrice ?? point.price),
    modal: point.price,
    lastYear: crop.lastYearHistory[i]?.price ?? null,
  }));

  return (
    <Card
      className={cn(
        "overflow-hidden p-0",
        highlight && "ring-2 ring-emerald-400",
      )}
    >
      {highlight ? (
        <div className="flex items-center justify-between bg-emerald-600 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-white">
          <span>{crop.crop}</span>
          {removable ? (
            <button
              onClick={onRemove}
              className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 hover:bg-white/30"
              aria-label="Remove crop"
            >
              <X className="h-3 w-3" />
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="p-5 sm:p-6">
        {/* Price header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            {!highlight ? (
              <p className="text-sm font-semibold text-slate-800">
                {crop.crop}
              </p>
            ) : null}
            <div className="mt-1 flex items-end gap-2">
              <p className="text-3xl font-bold text-slate-900">
                {formatINR(crop.price)}
              </p>
              <span className="pb-1 text-xs text-slate-500">
                {t.modal} · {t.perQuintal}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {t.min} {formatINR(crop.minPrice)} · {t.max}{" "}
              {formatINR(crop.maxPrice)}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold",
                  isLive
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-slate-50 text-slate-500",
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    isLive ? "bg-emerald-500" : "bg-slate-400",
                  )}
                />
                {isLive ? t.liveTag : t.refTag}
              </span>
              <span>
                {t.updated} {formatDate(crop.arrivalDate, lang)}
              </span>
              {crop.mandiCount > 0 ? (
                <span>
                  · {crop.mandiCount} {t.reportingMandis}
                </span>
              ) : null}
            </p>
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold",
              trend.bg,
              trend.className,
            )}
          >
            <TrendIcon className="h-4 w-4" />
            {crop.changePct > 0 ? "+" : ""}
            {crop.changePct}%
            <span className="text-xs font-normal text-slate-400">
              {t.vsPrev}
            </span>
          </span>
        </div>

        {/* Stat grid */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat
            label={t.monthRange}
            value={`${formatINR(crop.monthLow)} – ${formatINR(crop.monthHigh)}`}
          />
          <Stat label={t.monthAvg} value={formatINR(crop.monthAvg)} />
          <Stat label={t.lastYear} value={formatINR(crop.lastYearPrice)} />
          <Stat
            label={t.yoy}
            value={`${crop.yoyChangePct > 0 ? "+" : ""}${crop.yoyChangePct}%`}
            valueClass={
              crop.yoyChangePct > 0
                ? "text-emerald-600"
                : crop.yoyChangePct < 0
                  ? "text-rose-600"
                  : "text-slate-700"
            }
          />
        </div>

        {/* 30-day trend chart */}
        <div className="mt-5 h-64 rounded-2xl border border-slate-200 bg-white p-3">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={{ top: 8, right: 8, left: -10, bottom: 0 }}
            >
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
                width={52}
                domain={["auto", "auto"]}
                tickFormatter={(v) => `₹${v}`}
              />
              <Tooltip
                contentStyle={{ borderRadius: 14, border: "1px solid #e2e8f0" }}
                formatter={(value, name) => [
                  typeof value === "number" ? formatINR(value) : String(value),
                  String(name),
                ]}
              />
              <Legend />
              {/* Invisible base + visible band = min–max range shading. */}
              <Area
                dataKey="min"
                stackId="band"
                stroke="none"
                fill="none"
                legendType="none"
                name={t.min}
              />
              <Area
                dataKey="band"
                stackId="band"
                stroke="none"
                fill="#16a34a"
                fillOpacity={0.12}
                name={t.priceBand}
              />
              <Line
                type="monotone"
                dataKey="modal"
                name={t.modalLine}
                stroke="#16a34a"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="lastYear"
                name={t.lastYear}
                stroke="#94a3b8"
                strokeDasharray="5 4"
                strokeWidth={2}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Recommendation */}
        <div className={cn("mt-5 rounded-2xl border p-4", tone.ring)}>
          <div className="flex items-center gap-2">
            <Lightbulb className={cn("h-4 w-4", tone.icon)} />
            <span className="text-sm font-semibold text-slate-800">
              {t.advice}
            </span>
            <span
              className={cn(
                "ml-auto inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
                tone.chip,
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", tone.dot)} />
              {recLabel[crop.recommendation][lang]}
            </span>
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            {crop.recommendationReason}
          </p>
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-slate-800">
            <CalendarClock className="h-4 w-4 text-slate-500" />
            {t.bestWindow}: {crop.bestSellWindow}
          </p>
        </div>

        {/* Statistical forecast, sell-or-hold advisor and mandi comparison */}
        <PriceForecastPanel crop={crop.crop} lang={lang} />

        {/* Mandi-wise breakdown */}
        <div className="mt-5">
          <div className="flex items-center gap-2">
            <Store className="h-4 w-4 text-emerald-600" />
            <span className="text-sm font-semibold text-slate-800">
              {t.mandiTitle}
            </span>
          </div>
          <p className="text-xs text-slate-500">{t.mandiSub}</p>

          {crop.mandis.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              {t.noMandis}
            </p>
          ) : (
            <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200">
              <div className="max-h-72 overflow-auto">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-3 py-2 font-semibold">{t.market}</th>
                      <th className="hidden px-3 py-2 font-semibold sm:table-cell">
                        {t.district}
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        {t.min}
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        {t.max}
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        {t.modal}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {crop.mandis.map((m, i) => (
                      <tr
                        key={`${m.market}-${m.district}-${i}`}
                        className="border-t border-slate-100 hover:bg-emerald-50/40"
                      >
                        <td className="px-3 py-2">
                          <p className="font-medium text-slate-800">
                            {m.market}
                          </p>
                          <p className="flex items-center gap-1 text-[11px] text-slate-400">
                            <MapPin className="h-3 w-3" />
                            {m.state}
                          </p>
                        </td>
                        <td className="hidden px-3 py-2 text-slate-600 sm:table-cell">
                          {m.district}
                        </td>
                        <td className="px-3 py-2 text-right text-slate-600">
                          {formatINR(m.minPrice)}
                        </td>
                        <td className="px-3 py-2 text-right text-slate-600">
                          {formatINR(m.maxPrice)}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-slate-900">
                          {formatINR(m.modalPrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

function Stat({
  label,
  value,
  valueClass = "text-slate-900",
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className={cn("mt-1 text-sm font-bold", valueClass)}>{value}</p>
    </div>
  );
}
