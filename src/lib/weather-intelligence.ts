import type { ForecastDayData, WeatherData } from "@/lib/auth-client";

/**
 * Pure, framework-free helpers that turn raw live weather data into
 * farmer-focused intelligence: important dates, action windows, risk flags,
 * and chart-ready series. Keeping this logic here makes the view thin and the
 * derivations easy to test and reuse.
 */

export type Lang = "en" | "hi";

export type ImportantDateKind =
  | "rain"
  | "heat"
  | "cold"
  | "wind"
  | "spray"
  | "harvest"
  | "irrigation";

export interface ImportantDate {
  kind: ImportantDateKind;
  date: string;
  day: string;
  /** English + Hindi title so the view can pick without extra plumbing. */
  title: { en: string; hi: string };
  detail: { en: string; hi: string };
  severity: "high" | "medium" | "low";
}

export interface ActionWindow {
  kind: ImportantDateKind;
  label: { en: string; hi: string };
  window: { en: string; hi: string };
  recommendation: { en: string; hi: string };
  status: "good" | "caution" | "avoid";
}

export interface ChartPoint {
  label: string;
  tempMax: number | null;
  tempMin: number | null;
  rainChance: number;
  rain: number;
}

const WEEKDAY_HI: Record<string, string> = {
  Mon: "सोम",
  Tue: "मंगल",
  Wed: "बुध",
  Thu: "गुरु",
  Fri: "शुक्र",
  Sat: "शनि",
  Sun: "रवि",
};

/** Human-friendly date like "23 Aug" (en) / "23 अगस्त" (hi). */
export function formatDateLabel(dateStr: string, lang: Lang): string {
  if (!dateStr) return "";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
  });
}

export function localizedDay(day: string, lang: Lang): string {
  if (lang === "en") return day;
  return WEEKDAY_HI[day] ?? day;
}

/** Chart-ready series from the forecast days. */
export function toChartSeries(forecast: ForecastDayData[]): ChartPoint[] {
  return forecast.map((f) => ({
    label: f.day || f.date,
    tempMax: f.tempMax,
    tempMin: f.tempMin,
    rainChance: f.rainChance,
    rain: f.rain,
  }));
}

const RAIN_ALERT_THRESHOLD = 60; // % chance
const HEAVY_RAIN_MM = 15;
const HEAT_ALERT_C = 38;
const COLD_ALERT_C = 8;
const DRY_SPRAY_MAX_RAIN = 20; // % chance considered dry enough to spray

/**
 * Scans the forecast and flags the dates a farmer must plan around. Returns a
 * severity-sorted list so the highest-impact dates surface first.
 */
export function deriveImportantDates(data: WeatherData | null): ImportantDate[] {
  if (!data) return [];
  const dates: ImportantDate[] = [];

  for (const f of data.forecast) {
    const dateLabel = f.date || f.day;

    // Heavy rain / high rain probability.
    if (f.rainChance >= RAIN_ALERT_THRESHOLD || f.rain >= HEAVY_RAIN_MM) {
      const heavy = f.rain >= HEAVY_RAIN_MM;
      dates.push({
        kind: "rain",
        date: f.date,
        day: f.day,
        severity: heavy ? "high" : "medium",
        title: {
          en: heavy ? "Heavy rain expected" : "Rain likely",
          hi: heavy ? "भारी वर्षा की संभावना" : "वर्षा की संभावना",
        },
        detail: {
          en: `${f.rainChance}% chance, about ${f.rain} mm on ${dateLabel}. Hold spraying and secure harvested produce.`,
          hi: `${dateLabel} को ${f.rainChance}% संभावना, लगभग ${f.rain} मिमी। छिड़काव रोकें और कटी फसल सुरक्षित रखें।`,
        },
      });
    }

    // Heat stress.
    if (f.tempMax !== null && f.tempMax >= HEAT_ALERT_C) {
      dates.push({
        kind: "heat",
        date: f.date,
        day: f.day,
        severity: f.tempMax >= HEAT_ALERT_C + 4 ? "high" : "medium",
        title: { en: "Heat stress day", hi: "गर्मी तनाव दिवस" },
        detail: {
          en: `High of ${f.tempMax}°C on ${dateLabel}. Irrigate early morning or evening and avoid midday spraying.`,
          hi: `${dateLabel} को अधिकतम ${f.tempMax}°C। सुबह जल्दी या शाम को सिंचाई करें, दोपहर में छिड़काव न करें।`,
        },
      });
    }

    // Cold / frost risk.
    if (f.tempMin !== null && f.tempMin <= COLD_ALERT_C) {
      dates.push({
        kind: "cold",
        date: f.date,
        day: f.day,
        severity: f.tempMin <= COLD_ALERT_C - 4 ? "high" : "medium",
        title: { en: "Cold / frost risk", hi: "ठंड / पाला जोखिम" },
        detail: {
          en: `Low of ${f.tempMin}°C on ${dateLabel}. Consider light evening irrigation to protect sensitive crops.`,
          hi: `${dateLabel} को न्यूनतम ${f.tempMin}°C। संवेदनशील फसलों की सुरक्षा हेतु शाम को हल्की सिंचाई करें।`,
        },
      });
    }
  }

  const order = { high: 0, medium: 1, low: 2 } as const;
  return dates.sort((a, b) => order[a.severity] - order[b.severity]);
}

/**
 * Builds practical action windows (spray / irrigation / harvest) from the
 * near-term forecast so the farmer sees what to do and when.
 */
export function deriveActionWindows(data: WeatherData | null): ActionWindow[] {
  if (!data || data.forecast.length === 0) return [];
  const windows: ActionWindow[] = [];
  const days = data.forecast;

  // Spray window: first dry, non-extreme day.
  const sprayDay = days.find(
    (f) => f.rainChance <= DRY_SPRAY_MAX_RAIN && (f.tempMax ?? 0) < HEAT_ALERT_C,
  );
  if (sprayDay) {
    windows.push({
      kind: "spray",
      status: "good",
      label: { en: "Spraying window", hi: "छिड़काव समय" },
      window: {
        en: `${sprayDay.day} (${sprayDay.rainChance}% rain)`,
        hi: `${sprayDay.day} (${sprayDay.rainChance}% वर्षा)`,
      },
      recommendation: {
        en: "Dry, calm conditions. Spray in the early morning for best absorption.",
        hi: "सूखा, शांत मौसम। सर्वोत्तम अवशोषण हेतु सुबह जल्दी छिड़काव करें।",
      },
    });
  } else {
    windows.push({
      kind: "spray",
      status: "avoid",
      label: { en: "Spraying window", hi: "छिड़काव समय" },
      window: { en: "No dry window soon", hi: "जल्द सूखा समय नहीं" },
      recommendation: {
        en: "Rain probability stays high. Postpone spraying to avoid wash-off.",
        hi: "वर्षा की संभावना अधिक है। बहाव से बचने हेतु छिड़काव टालें।",
      },
    });
  }

  // Irrigation window: run-up of dry, warm days before the next rain.
  const nextRain = days.find((f) => f.rainChance >= RAIN_ALERT_THRESHOLD);
  if (nextRain) {
    windows.push({
      kind: "irrigation",
      status: "caution",
      label: { en: "Irrigation planning", hi: "सिंचाई योजना" },
      window: {
        en: `Rain due ${nextRain.day}`,
        hi: `${nextRain.day} को वर्षा`,
      },
      recommendation: {
        en: `Rain expected on ${nextRain.day}. Reduce irrigation now and let rainfall cover crop water need.`,
        hi: `${nextRain.day} को वर्षा अपेक्षित। अभी सिंचाई कम करें और वर्षा से फसल की जल आवश्यकता पूरी होने दें।`,
      },
    });
  } else {
    windows.push({
      kind: "irrigation",
      status: "good",
      label: { en: "Irrigation planning", hi: "सिंचाई योजना" },
      window: { en: "No rain in forecast", hi: "पूर्वानुमान में वर्षा नहीं" },
      recommendation: {
        en: "Little rain ahead. Irrigate on schedule, preferably early morning.",
        hi: "आगे वर्षा कम है। समय पर सिंचाई करें, अधिमानतः सुबह जल्दी।",
      },
    });
  }

  // Harvest window: dry stretch of two or more consecutive low-rain days.
  const dryStretch = findDryStretch(days);
  if (dryStretch) {
    windows.push({
      kind: "harvest",
      status: "good",
      label: { en: "Harvest / drying window", hi: "कटाई / सुखाई समय" },
      window: {
        en: `${dryStretch.start.day} – ${dryStretch.end.day}`,
        hi: `${dryStretch.start.day} – ${dryStretch.end.day}`,
      },
      recommendation: {
        en: "A dry stretch is ideal for harvesting and open-air drying of grain.",
        hi: "सूखा दौर कटाई और अनाज को खुले में सुखाने हेतु उपयुक्त है।",
      },
    });
  } else {
    windows.push({
      kind: "harvest",
      status: "caution",
      label: { en: "Harvest / drying window", hi: "कटाई / सुखाई समय" },
      window: { en: "Unsettled weather", hi: "अस्थिर मौसम" },
      recommendation: {
        en: "No long dry spell yet. Keep harvested produce covered and off the ground.",
        hi: "अभी लंबा सूखा दौर नहीं। कटी फसल को ढककर और जमीन से ऊपर रखें।",
      },
    });
  }

  return windows;
}

function findDryStretch(
  days: ForecastDayData[],
): { start: ForecastDayData; end: ForecastDayData } | null {
  let start: ForecastDayData | null = null;
  let end: ForecastDayData | null = null;
  for (const f of days) {
    if (f.rainChance <= DRY_SPRAY_MAX_RAIN) {
      if (!start) start = f;
      end = f;
      if (start && end && start !== end) {
        return { start, end };
      }
    } else {
      start = null;
      end = null;
    }
  }
  return null;
}
