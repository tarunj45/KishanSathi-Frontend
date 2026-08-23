"use client";

import { CloudRain, Droplets, ThermometerSun, Wind } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { CurrentWeather } from "@/lib/types";
import type { Lang } from "@/lib/use-language";

const strings = {
  en: {
    title: "Current weather",
    humidity: "Humidity",
    wind: "Wind",
    soil: "Soil moisture",
    rain48: "Rain (48h)",
  },
  hi: {
    title: "वर्तमान मौसम",
    humidity: "आर्द्रता",
    wind: "हवा",
    soil: "मिट्टी की नमी",
    rain48: "वर्षा (48घं)",
  },
} as const;

interface WeatherCardProps {
  weather: CurrentWeather;
  lang: Lang;
}

export function WeatherCard({ weather, lang }: WeatherCardProps) {
  const t = strings[lang];
  const temp =
    weather.temperature !== null ? `${Math.round(weather.temperature)}°C` : "—";

  const metrics = [
    {
      label: t.humidity,
      value: weather.humidity !== null ? `${weather.humidity}%` : "—",
      icon: Droplets,
    },
    {
      label: t.wind,
      value:
        weather.windSpeed !== null ? `${Math.round(weather.windSpeed)} km/h` : "—",
      icon: Wind,
    },
    {
      label: t.soil,
      value:
        weather.soilMoisture !== null ? `${weather.soilMoisture}%` : "—",
      icon: Droplets,
    },
    {
      label: t.rain48,
      value: `${weather.rainNext48h} mm`,
      icon: CloudRain,
    },
  ];

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-emerald-700">{t.title}</p>
          <p className="mt-2 text-4xl font-bold text-slate-900">{temp}</p>
          <p className="mt-1 text-sm text-slate-600">{weather.condition}</p>
        </div>
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <ThermometerSun className="h-6 w-6" />
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.label}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5"
            >
              <Icon className="h-4 w-4 shrink-0 text-sky-600" />
              <div className="min-w-0">
                <p className="truncate text-xs text-slate-500">{m.label}</p>
                <p className="text-sm font-semibold text-slate-900">{m.value}</p>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
