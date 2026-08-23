"use client";

import Link from "next/link";
import { ArrowRight, Minus, TrendingDown, TrendingUp } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { MarketPrice } from "@/lib/types";
import type { Lang } from "@/lib/use-language";

const strings = {
  en: { title: "Mandi prices", subtitle: "Per quintal", viewAll: "Open market prices", empty: "Add your crops to see mandi prices." },
  hi: { title: "मंडी भाव", subtitle: "प्रति क्विंटल", viewAll: "बाज़ार भाव खोलें", empty: "मंडी भाव देखने के लिए अपनी फसलें जोड़ें।" },
} as const;

interface MarketSnapshotProps {
  prices: MarketPrice[];
  lang: Lang;
}

const trendMeta = {
  up: { icon: TrendingUp, className: "text-emerald-600" },
  down: { icon: TrendingDown, className: "text-rose-600" },
  flat: { icon: Minus, className: "text-slate-500" },
} as const;

export function MarketSnapshot({ prices, lang }: MarketSnapshotProps) {
  const t = strings[lang];

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-emerald-700">{t.title}</p>
          <p className="text-xs text-slate-500">{t.subtitle}</p>
        </div>
      </div>

      {prices.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          {t.empty}
        </p>
      ) : (
        <div className="mt-4 space-y-2.5">
          {prices.map((p) => {
            const meta = trendMeta[p.trend];
            const Icon = meta.icon;
            return (
              <div
                key={p.crop}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3"
              >
                <span className="text-sm font-semibold text-slate-800">
                  {p.crop}
                </span>
                <span className="flex items-center gap-3">
                  <span className="text-sm font-bold text-slate-900">
                    ₹{p.price.toLocaleString("en-IN")}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${meta.className}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {p.changePct > 0 ? "+" : ""}
                    {p.changePct}%
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      )}

      <Link
        href="/market-prices"
        className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline"
      >
        {t.viewAll}
        <ArrowRight className="h-4 w-4" />
      </Link>
    </Card>
  );
}
