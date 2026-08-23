"use client";

import { ChevronDown, ChevronUp, Plus } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { MarketCrop } from "@/lib/auth-client";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import { CropDetail } from "./crop-detail";
import {
  formatINR,
  marketLabels,
  recLabel,
  recTone,
  trendMeta,
} from "./market-shared";

interface CropCardProps {
  crop: MarketCrop;
  lang: Lang;
  open: boolean;
  onToggle: () => void;
  onAdd: () => void;
}

/**
 * A full-column summary row for a popular crop. Clicking it expands the full
 * `CropDetail` (chart + trends + advice) inline, matching the current crop.
 */
export function CropCard({ crop, lang, open, onToggle, onAdd }: CropCardProps) {
  const t = marketLabels[lang];
  const tone = recTone[crop.recommendation];
  const trend = trendMeta[crop.trend];
  const TrendIcon = trend.icon;

  return (
    <Card className="overflow-hidden">
      <button
        onClick={onToggle}
        className="flex w-full items-center gap-4 p-4 text-left transition hover:bg-slate-50 sm:p-5"
      >
        {/* Name + recommendation */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-semibold text-slate-900">
              {crop.crop}
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                tone.chip,
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", tone.dot)} />
              {recLabel[crop.recommendation][lang]}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {t.weekAvg}: {formatINR(crop.weekAvg)} ·{" "}
            {t.yoy} {crop.yoyChangePct > 0 ? "+" : ""}
            {crop.yoyChangePct}%
          </p>
        </div>

        {/* Price + change */}
        <div className="text-right">
          <p className="text-lg font-bold text-slate-900">
            {formatINR(crop.price)}
          </p>
          <span
            className={cn(
              "inline-flex items-center gap-1 text-xs font-semibold",
              trend.className,
            )}
          >
            <TrendIcon className="h-3.5 w-3.5" />
            {crop.changePct > 0 ? "+" : ""}
            {crop.changePct}%
          </span>
        </div>

        <span className="text-slate-400">
          {open ? (
            <ChevronUp className="h-5 w-5" />
          ) : (
            <ChevronDown className="h-5 w-5" />
          )}
        </span>
      </button>

      {open ? (
        <div className="border-t border-slate-100 bg-slate-50/60 p-4 sm:p-5">
          <CropDetail crop={crop} lang={lang} />
          <button
            onClick={onAdd}
            className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-emerald-200 bg-white px-4 py-2 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50"
          >
            <Plus className="h-4 w-4" />
            {t.add}
          </button>
        </div>
      ) : null}
    </Card>
  );
}
