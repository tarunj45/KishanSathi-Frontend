"use client";

import { CloudRain } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { ForecastDay } from "@/lib/types";
import type { Lang } from "@/lib/use-language";

const strings = {
  en: { title: "7-day forecast", empty: "Forecast will appear once your location is set." },
  hi: { title: "7-दिन का पूर्वानुमान", empty: "स्थान सेट होने पर पूर्वानुमान दिखेगा।" },
} as const;

interface ForecastStripProps {
  forecast: ForecastDay[];
  lang: Lang;
}

export function ForecastStrip({ forecast, lang }: ForecastStripProps) {
  const t = strings[lang];

  return (
    <Card className="p-5 sm:p-6">
      <p className="text-sm font-semibold text-emerald-700">{t.title}</p>

      {forecast.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          {t.empty}
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {forecast.map((f) => (
            <div
              key={f.date || f.day}
              className="rounded-2xl border border-slate-200 bg-white p-3 text-center"
            >
              <p className="text-xs font-semibold text-slate-900">{f.day}</p>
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
      )}
    </Card>
  );
}
