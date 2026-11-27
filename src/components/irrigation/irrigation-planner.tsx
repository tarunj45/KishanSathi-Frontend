"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  CloudRain,
  Droplet,
  Droplets,
  Eye,
  Gauge,
  Info,
  Leaf,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Ruler,
  Save,
  Sprout,
  Timer,
  Trash2,
  TrendingDown,
  Waves,
} from "lucide-react";
import {
  Bar,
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

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  apiComputeSchedule,
  apiCreateIrrigationPlan,
  apiDeleteIrrigationEvent,
  apiDeleteIrrigationPlan,
  apiGetIrrigationOverview,
  apiGetIrrigationUsage,
  apiGetPlanSchedule,
  apiListIrrigationEvents,
  apiLogIrrigation,
  type CropOption,
  type DayAction,
  type IrrigationEvent,
  type IrrigationOptions,
  type IrrigationPlan,
  type IrrigationSchedule,
  type Severity,
  type StageKey,
} from "@/lib/irrigation-client";
import { getToken } from "@/lib/use-auth";
import { useLanguage, type Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Translations                                                        */
/* ------------------------------------------------------------------ */

const strings = {
  en: {
    eyebrow: "Irrigation planning",
    title: "Water your crop on the right day",
    subtitle:
      "A day-by-day watering plan built from your crop, soil and the live rainfall forecast.",
    loading: "Building your irrigation plan...",
    refresh: "Refresh",
    recalculating: "Updating...",
    signIn: "Please sign in to plan your irrigation.",
    loadError: "Could not build your irrigation plan. Please try again.",

    // Config bar
    setup: "Your plot",
    crop: "Crop",
    area: "Area (acres)",
    sowing: "Sowing date",
    soil: "Soil type",
    method: "Watering method",
    pump: "Pump (litres/hour)",
    savePlot: "Save plot",
    saving: "Saving...",
    saved: "Plot saved",

    // Plots strip
    myPlots: "My plots",
    unnamedPlot: "Plot",
    deletePlot: "Delete this plot?",
    custom: "Quick plan",

    // KPIs
    nextIrrigation: "Next irrigation",
    today: "Today",
    tomorrow: "Tomorrow",
    inDays: "in {n} days",
    notNeeded: "Not needed in {n} days",
    applyDepth: "Water to apply",
    pumpTime: "Pump time",
    volume: "Volume needed",
    soilMoisture: "Soil moisture now",
    savedVsFlood: "Saved vs flood",
    rainCredit: "Rain expected ({n}d)",
    cropNeed: "Crop needs ({n}d)",

    // Stage timeline
    stageTitle: "Crop stage",
    stageInitial: "Early",
    stageDevelopment: "Growing",
    stageMid: "Peak",
    stageLate: "Ripening",
    day: "Day",
    sown: "Sown",
    harvest: "Harvest",
    dayOf: "Day {a} of {b}",
    rootDepth: "Root depth",
    waterFactor: "Water factor (Kc)",

    // Chart
    balanceTitle: "Water balance, next {n} days",
    balanceHint:
      "Bars show what the crop drinks against what the rain gives. The line is the water left in the soil.",
    cropWater: "Crop use (mm)",
    rainfall: "Rainfall (mm)",
    moistureLine: "Soil water left (%)",
    stressLine: "Stress line",

    // Action panel
    actionTitle: "What to do next",
    irrigateOn: "Irrigate on",
    netToRoots: "Reaching the roots",
    grossToPump: "You must pump",
    becauseEfficiency: "{m} loses {p}% on the way",
    noIrrigationTitle: "No irrigation needed",
    noIrrigationBody:
      "Rain and the water already in your soil cover the crop for the next {n} days.",
    advisories: "Field advice",
    cropTips: "Crop notes",

    // Day strip
    scheduleTitle: "Day-by-day plan",
    scheduleHint: "Scroll sideways for the full {n} days.",
    projected: "Estimate",
    actionIrrigate: "Irrigate",
    actionHoldRain: "Wait for rain",
    actionMonitor: "No water",
    actionNoAction: "Season over",
    left: "left",

    // Log
    logTitle: "Log a watering",
    logHint: "Recording what you actually did makes the next plan sharper.",
    logDate: "Date",
    logDepth: "Depth (mm)",
    logHours: "Pump hours",
    logNote: "Note (optional)",
    logNotePlaceholder: "e.g. watered the north side",
    logSubmit: "Save watering",
    logNeedValue: "Enter the depth in mm or the pump hours.",
    logUseAdvice: "Use advised {n} mm",
    historyTitle: "Recent waterings",
    historyEmpty: "No waterings logged yet.",
    thisMonth: "This month",
    times: "{n} times",
    deleteEvent: "Delete this record?",
    lastWatered: "Last watered",
    daysAgo: "{n} days ago",
    never: "Not recorded",
  },
  hi: {
    eyebrow: "सिंचाई योजना",
    title: "अपनी फसल को सही दिन पानी दें",
    subtitle:
      "आपकी फसल, मिट्टी और बारिश के ताज़ा पूर्वानुमान से बनी दिन-प्रतिदिन की सिंचाई योजना।",
    loading: "आपकी सिंचाई योजना बन रही है...",
    refresh: "ताज़ा करें",
    recalculating: "अपडेट हो रहा है...",
    signIn: "सिंचाई योजना बनाने के लिए कृपया साइन इन करें।",
    loadError: "सिंचाई योजना नहीं बन सकी। कृपया फिर कोशिश करें।",

    setup: "आपका खेत",
    crop: "फसल",
    area: "क्षेत्र (एकड़)",
    sowing: "बुवाई की तारीख",
    soil: "मिट्टी का प्रकार",
    method: "सिंचाई का तरीका",
    pump: "पंप (लीटर/घंटा)",
    savePlot: "खेत सहेजें",
    saving: "सहेजा जा रहा है...",
    saved: "खेत सहेजा गया",

    myPlots: "मेरे खेत",
    unnamedPlot: "खेत",
    deletePlot: "यह खेत हटाएं?",
    custom: "तुरंत योजना",

    nextIrrigation: "अगली सिंचाई",
    today: "आज",
    tomorrow: "कल",
    inDays: "{n} दिन में",
    notNeeded: "{n} दिन तक ज़रूरत नहीं",
    applyDepth: "देने योग्य पानी",
    pumpTime: "पंप चलाने का समय",
    volume: "कुल पानी",
    soilMoisture: "मिट्टी की नमी अब",
    savedVsFlood: "फ्लड से बचत",
    rainCredit: "बारिश ({n} दिन)",
    cropNeed: "फसल की ज़रूरत ({n} दिन)",

    stageTitle: "फसल की अवस्था",
    stageInitial: "शुरुआती",
    stageDevelopment: "बढ़वार",
    stageMid: "पूर्ण विकास",
    stageLate: "पकाव",
    day: "दिन",
    sown: "बुवाई",
    harvest: "कटाई",
    dayOf: "{b} में से {a}वां दिन",
    rootDepth: "जड़ की गहराई",
    waterFactor: "जल गुणांक (Kc)",

    balanceTitle: "जल संतुलन, अगले {n} दिन",
    balanceHint:
      "पट्टियाँ बताती हैं फसल कितना पानी पीती है और बारिश कितना देती है। रेखा मिट्टी में बचा पानी दिखाती है।",
    cropWater: "फसल की खपत (मिमी)",
    rainfall: "बारिश (मिमी)",
    moistureLine: "मिट्टी में बचा पानी (%)",
    stressLine: "तनाव रेखा",

    actionTitle: "आगे क्या करें",
    irrigateOn: "सिंचाई करें",
    netToRoots: "जड़ों तक पहुंचेगा",
    grossToPump: "पंप करना होगा",
    becauseEfficiency: "{m} में {p}% पानी रास्ते में बर्बाद होता है",
    noIrrigationTitle: "सिंचाई की ज़रूरत नहीं",
    noIrrigationBody:
      "बारिश और मिट्टी में मौजूद पानी अगले {n} दिन फसल के लिए पर्याप्त है।",
    advisories: "खेत सलाह",
    cropTips: "फसल जानकारी",

    scheduleTitle: "दिन-प्रतिदिन योजना",
    scheduleHint: "पूरे {n} दिन देखने के लिए बगल में स्क्रॉल करें।",
    projected: "अनुमान",
    actionIrrigate: "सिंचाई करें",
    actionHoldRain: "बारिश का इंतज़ार",
    actionMonitor: "पानी नहीं",
    actionNoAction: "मौसम पूरा",
    left: "बचा",

    logTitle: "सिंचाई दर्ज करें",
    logHint: "आपने वास्तव में क्या किया, यह दर्ज करने से अगली योजना और सटीक बनती है।",
    logDate: "तारीख",
    logDepth: "गहराई (मिमी)",
    logHours: "पंप के घंटे",
    logNote: "टिप्पणी (वैकल्पिक)",
    logNotePlaceholder: "जैसे उत्तर वाले हिस्से में पानी दिया",
    logSubmit: "सिंचाई सहेजें",
    logNeedValue: "मिमी में गहराई या पंप के घंटे दर्ज करें।",
    logUseAdvice: "सलाह अनुसार {n} मिमी",
    historyTitle: "हाल की सिंचाई",
    historyEmpty: "अभी कोई सिंचाई दर्ज नहीं है।",
    thisMonth: "इस महीने",
    times: "{n} बार",
    deleteEvent: "यह रिकॉर्ड हटाएं?",
    lastWatered: "पिछली सिंचाई",
    daysAgo: "{n} दिन पहले",
    never: "दर्ज नहीं",
  },
} as const;

function fill(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    String(values[key] ?? `{${key}}`),
  );
}

/* ------------------------------------------------------------------ */
/* Bilingual label maps for the backend's stable codes                 */
/* ------------------------------------------------------------------ */

const SOIL_LABELS: Record<string, { en: string; hi: string }> = {
  sandy: { en: "Sandy", hi: "बलुई" },
  laterite: { en: "Laterite", hi: "लैटेराइट" },
  red: { en: "Red", hi: "लाल" },
  mountain: { en: "Mountain / hilly", hi: "पहाड़ी" },
  saline: { en: "Saline / alkaline", hi: "लवणीय / क्षारीय" },
  loamy: { en: "Loamy", hi: "दोमट" },
  alluvial: { en: "Alluvial", hi: "जलोढ़" },
  silt: { en: "Silt", hi: "गादयुक्त" },
  clay: { en: "Clay", hi: "चिकनी" },
  black: { en: "Black (regur)", hi: "काली" },
};

const METHOD_LABELS: Record<string, { en: string; hi: string }> = {
  flood: { en: "Flood", hi: "फ्लड (क्यारी)" },
  basin: { en: "Basin", hi: "थाला" },
  furrow: { en: "Furrow", hi: "नाली / कूंड" },
  sprinkler: { en: "Sprinkler", hi: "फुहारा" },
  drip: { en: "Drip", hi: "टपक (ड्रिप)" },
};

const CATEGORY_LABELS: Record<string, { en: string; hi: string }> = {
  cereal: { en: "Cereals & millets", hi: "अनाज और मोटे अनाज" },
  pulse: { en: "Pulses", hi: "दालें" },
  oilseed: { en: "Oilseeds", hi: "तिलहन" },
  vegetable: { en: "Vegetables", hi: "सब्ज़ियाँ" },
  fruit: { en: "Fruits", hi: "फल" },
  spice: { en: "Spices", hi: "मसाले" },
  cash: { en: "Cash crops", hi: "नकदी फसलें" },
  fodder: { en: "Fodder", hi: "चारा" },
};

/** Hindi names for the crops farmers most often plan irrigation for. */
const CROP_NAMES_HI: Record<string, string> = {
  rice: "धान",
  wheat: "गेहूं",
  maize: "मक्का",
  bajra: "बाजरा",
  jowar: "ज्वार",
  barley: "जौ",
  ragi: "रागी",
  gram: "चना",
  tur: "अरहर",
  moong: "मूंग",
  urad: "उड़द",
  lentil: "मसूर",
  mustard: "सरसों",
  groundnut: "मूंगफली",
  soybean: "सोयाबीन",
  sunflower: "सूरजमुखी",
  sesame: "तिल",
  cotton: "कपास",
  sugarcane: "गन्ना",
  potato: "आलू",
  tomato: "टमाटर",
  onion: "प्याज",
  brinjal: "बैंगन",
  cauliflower: "फूलगोभी",
  cabbage: "पत्तागोभी",
  okra: "भिंडी",
  chilli: "मिर्च",
  peas: "मटर",
  carrot: "गाजर",
  cucumber: "खीरा",
  garlic: "लहसुन",
  turmeric: "हल्दी",
  ginger: "अदरक",
  coriander: "धनिया",
  cumin: "जीरा",
  banana: "केला",
  mango: "आम",
  guava: "अमरूद",
  papaya: "पपीता",
  grapes: "अंगूर",
  pomegranate: "अनार",
  watermelon: "तरबूज",
  berseem: "बरसीम",
};

const STAGE_LABEL_KEYS: Record<StageKey, keyof typeof strings.en> = {
  initial: "stageInitial",
  development: "stageDevelopment",
  mid: "stageMid",
  late: "stageLate",
};

const WATER_NEED_LABELS: Record<string, { en: string; hi: string }> = {
  low: { en: "Low water", hi: "कम पानी" },
  medium: { en: "Medium water", hi: "मध्यम पानी" },
  high: { en: "High water", hi: "अधिक पानी" },
};

/** Advisory codes -> farmer-facing sentences. `{v}` is the number from the API. */
const ADVISORY_TEXT: Record<string, { en: string; hi: string }> = {
  soil_critically_dry: {
    en: "Soil is very dry ({v}%). Water as soon as you can.",
    hi: "मिट्टी बहुत सूखी है ({v}%)। जल्द से जल्द पानी दें।",
  },
  soil_drying: {
    en: "Soil is drying out ({v}%). Keep the next watering close.",
    hi: "मिट्टी सूख रही है ({v}%)। अगली सिंचाई नज़दीक रखें।",
  },
  irrigate_today: {
    en: "Your crop needs water today.",
    hi: "आपकी फसल को आज पानी चाहिए।",
  },
  irrigate_soon: {
    en: "Get ready to irrigate within {v} days.",
    hi: "{v} दिन के भीतर सिंचाई की तैयारी रखें।",
  },
  no_irrigation_needed: {
    en: "No irrigation needed in this window. Keep watching the soil.",
    hi: "इस अवधि में सिंचाई की ज़रूरत नहीं। मिट्टी पर नज़र रखें।",
  },
  heavy_rain_drain: {
    en: "Heavy rain coming ({v} mm). Open your drains and skip watering.",
    hi: "भारी बारिश आ रही है ({v} मिमी)। नालियां खोलें और सिंचाई न करें।",
  },
  rain_saves_water: {
    en: "About {v} mm of rain is expected — it will cover part of the need.",
    hi: "लगभग {v} मिमी बारिश की संभावना है — यह ज़रूरत का कुछ हिस्सा पूरा करेगी।",
  },
  irrigate_early_or_late: {
    en: "It is hot ({v}°C). Water early morning or after sunset to cut losses.",
    hi: "गर्मी है ({v}°C)। नुकसान कम करने के लिए सुबह जल्दी या शाम को पानी दें।",
  },
  wind_hurts_sprinkler: {
    en: "Wind at {v} km/h will blow sprinkler spray away. Wait for calmer air.",
    hi: "{v} किमी/घंटा हवा फुहारे का पानी उड़ा देगी। हवा थमने का इंतज़ार करें।",
  },
  consider_drip: {
    en: "Drip would save about {v} mm of pumping over this fortnight.",
    hi: "ड्रिप से इस पखवाड़े लगभग {v} मिमी पानी पंप करने से बचत होगी।",
  },
  light_frequent_watering: {
    en: "Light soil holds little water — water less at a time, but more often.",
    hi: "हल्की मिट्टी कम पानी रोकती है — एक बार में कम, पर बार-बार पानी दें।",
  },
  avoid_overwatering_heavy_soil: {
    en: "Heavy soil drains slowly. Avoid standing water so roots can breathe.",
    hi: "भारी मिट्टी देर से सूखती है। जड़ों को हवा मिले, पानी जमा न होने दें।",
  },
  water_hungry_crop: {
    en: "This crop is water hungry — never let the soil dry right out.",
    hi: "यह फसल अधिक पानी चाहती है — मिट्टी को पूरी तरह सूखने न दें।",
  },
};

/** Per-day reason codes -> short explanations. */
const REASON_TEXT: Record<string, { en: string; hi: string }> = {
  root_zone_depleted: {
    en: "Soil water has run down to the stress point.",
    hi: "मिट्टी का पानी तनाव स्तर तक घट गया है।",
  },
  rain_expected_tomorrow: {
    en: "Rain tomorrow will do the job — save your diesel.",
    hi: "कल की बारिश यह काम कर देगी — डीज़ल बचाएं।",
  },
  rain_credited: {
    en: "Forecast rain has been deducted from the amount.",
    hi: "पूर्वानुमानित बारिश मात्रा से घटा दी गई है।",
  },
  partial_refill: {
    en: "Too big a deficit for one pass — the rest follows shortly.",
    hi: "एक बार में पूरी कमी नहीं भर सकती — बाकी जल्द ही।",
  },
  rain_covers_need: {
    en: "Rain covers what the crop drinks today.",
    hi: "आज फसल की खपत बारिश से पूरी हो रही है।",
  },
  soil_has_enough: {
    en: "Soil still holds enough water.",
    hi: "मिट्टी में अभी पर्याप्त पानी है।",
  },
  season_over: {
    en: "Past the harvest date for this crop.",
    hi: "इस फसल की कटाई की तारीख निकल चुकी है।",
  },
  projected: {
    en: "Beyond the forecast — estimated from recent days.",
    hi: "पूर्वानुमान से आगे — हाल के दिनों से अनुमानित।",
  },
};

const ACTION_META: Record<
  DayAction,
  { labelKey: keyof typeof strings.en; tile: string; chip: string; icon: typeof Droplets }
> = {
  irrigate: {
    labelKey: "actionIrrigate",
    tile: "border-sky-300 bg-sky-50",
    chip: "border-sky-300 bg-sky-100 text-sky-900",
    icon: Droplets,
  },
  hold_rain: {
    labelKey: "actionHoldRain",
    tile: "border-amber-200 bg-amber-50",
    chip: "border-amber-300 bg-amber-100 text-amber-900",
    icon: CloudRain,
  },
  monitor: {
    labelKey: "actionMonitor",
    tile: "border-slate-200 bg-white",
    chip: "border-slate-200 bg-slate-100 text-slate-700",
    icon: Eye,
  },
  no_action: {
    labelKey: "actionNoAction",
    tile: "border-slate-200 bg-slate-50",
    chip: "border-slate-200 bg-slate-100 text-slate-500",
    icon: CheckCircle2,
  },
};

const SEVERITY_TONE: Record<Severity, { row: string; icon: string }> = {
  high: { row: "border-rose-200 bg-rose-50 text-rose-900", icon: "text-rose-600" },
  medium: {
    row: "border-amber-200 bg-amber-50 text-amber-900",
    icon: "text-amber-600",
  },
  low: {
    row: "border-emerald-200 bg-emerald-50 text-emerald-900",
    icon: "text-emerald-700",
  },
};

/* ------------------------------------------------------------------ */
/* Formatting helpers                                                  */
/* ------------------------------------------------------------------ */

const locale = (lang: Lang) => (lang === "hi" ? "hi-IN" : "en-IN");

function labelFor(
  map: Record<string, { en: string; hi: string }>,
  key: string,
  lang: Lang,
): string {
  return map[key]?.[lang] ?? key.charAt(0).toUpperCase() + key.slice(1);
}

function cropName(key: string, fallback: string, lang: Lang): string {
  if (lang === "hi" && CROP_NAMES_HI[key]) return CROP_NAMES_HI[key];
  return fallback;
}

function mm(value: number, digits = 1): string {
  return `${value.toFixed(digits)}`;
}

/** Litres get unreadable fast (one flood pass can be a million), so scale. */
function formatVolume(liters: number, lang: Lang): { value: string; unit: string } {
  const loc = locale(lang);
  if (liters >= 1_000_000) {
    return {
      value: (liters / 1_000_000).toLocaleString(loc, {
        maximumFractionDigits: 2,
      }),
      unit: lang === "hi" ? "करोड़ लीटर" : "ML",
    };
  }
  if (liters >= 1_000) {
    return {
      value: (liters / 1_000).toLocaleString(loc, { maximumFractionDigits: 1 }),
      unit: lang === "hi" ? "हज़ार लीटर" : "kL",
    };
  }
  return {
    value: Math.round(liters).toLocaleString(loc),
    unit: lang === "hi" ? "लीटर" : "L",
  };
}

function formatHours(value: number, lang: Lang): string {
  if (value >= 10) return `${Math.round(value)}`;
  return value.toLocaleString(locale(lang), { maximumFractionDigits: 1 });
}

function formatDate(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale(lang), {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDayMonth(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale(lang), { day: "numeric", month: "short" });
}

function weekday(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(locale(lang), { weekday: "short" });
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function whenLabel(
  daysFromNow: number,
  t: { today: string; tomorrow: string; inDays: string },
): string {
  if (daysFromNow === 0) return t.today;
  if (daysFromNow === 1) return t.tomorrow;
  return fill(t.inDays, { n: daysFromNow });
}

/* ------------------------------------------------------------------ */
/* Small presentational pieces                                         */
/* ------------------------------------------------------------------ */

const inputClass =
  "w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100";

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </span>
      {children}
    </label>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
  unit,
  hint,
  tone = "plain",
}: {
  icon: typeof Droplets;
  label: string;
  value: string;
  unit?: string;
  hint?: string;
  tone?: "plain" | "water" | "warn" | "good";
}) {
  const tones = {
    plain: "border-slate-200 bg-white",
    water: "border-sky-200 bg-sky-50",
    warn: "border-amber-200 bg-amber-50",
    good: "border-emerald-200 bg-emerald-50",
  } as const;
  const iconTones = {
    plain: "bg-slate-100 text-slate-600",
    water: "bg-sky-100 text-sky-700",
    warn: "bg-amber-100 text-amber-700",
    good: "bg-emerald-100 text-emerald-700",
  } as const;

  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-3 rounded-2xl border p-3",
        tones[tone],
      )}
    >
      <span
        className={cn(
          "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
          iconTones[tone],
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </span>
        <span className="block truncate text-lg font-bold leading-tight text-slate-900">
          {value}
          {unit ? (
            <span className="ml-1 text-xs font-semibold text-slate-500">
              {unit}
            </span>
          ) : null}
        </span>
        {hint ? (
          <span className="block truncate text-[11px] text-slate-500">{hint}</span>
        ) : null}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

interface FormState {
  cropKey: string;
  areaAcres: string;
  sowingDate: string;
  soilType: string;
  method: string;
  pumpLph: string;
}

interface LogFormState {
  irrigatedOn: string;
  waterMm: string;
  hours: string;
  note: string;
}

const EMPTY_LOG: LogFormState = {
  irrigatedOn: todayISO(),
  waterMm: "",
  hours: "",
  note: "",
};

const HORIZON_DAYS = 14;

function formFromSchedule(s: IrrigationSchedule): FormState {
  return {
    cropKey: s.crop.key,
    areaAcres: String(s.areaAcres),
    sowingDate: s.sowingDate,
    soilType: s.soil.key,
    method: s.method.key,
    pumpLph: String(Math.round(s.pumpLph)),
  };
}

function formFromPlan(p: IrrigationPlan, fallback: FormState): FormState {
  return {
    cropKey: p.cropKey,
    areaAcres: String(p.areaAcres),
    sowingDate: p.sowingDate,
    soilType: p.soilType ?? fallback.soilType,
    method: p.method,
    pumpLph: String(Math.round(p.pumpLph ?? Number(fallback.pumpLph))),
  };
}

export function IrrigationPlanner() {
  const { lang } = useLanguage();
  const t = strings[lang];

  const [schedule, setSchedule] = useState<IrrigationSchedule | null>(null);
  const [plans, setPlans] = useState<IrrigationPlan[]>([]);
  const [events, setEvents] = useState<IrrigationEvent[]>([]);
  const [options, setOptions] = useState<IrrigationOptions | null>(null);
  const [monthTotals, setMonthTotals] = useState({
    liters: 0,
    hours: 0,
    count: 0,
  });

  const [form, setForm] = useState<FormState | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(false);

  const [savingPlot, setSavingPlot] = useState(false);
  const [plotSaved, setPlotSaved] = useState(false);

  const [logForm, setLogForm] = useState<LogFormState>(EMPTY_LOG);
  const [logError, setLogError] = useState<string | null>(null);
  const [logSaving, setLogSaving] = useState(false);
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);

  const hydrated = useRef(false);

  /* --- Initial load ------------------------------------------------- */

  const loadOverview = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setNeedsAuth(true);
      setLoading(false);
      return;
    }
    try {
      const data = await apiGetIrrigationOverview(token, HORIZON_DAYS);
      setPlans(data.plans);
      setEvents(data.recentEvents);
      setOptions(data.options);
      setMonthTotals({
        liters: data.litersThisMonth,
        hours: data.hoursThisMonth,
        count: data.eventsThisMonth,
      });
      if (data.schedule) {
        setSchedule(data.schedule);
        setForm(formFromSchedule(data.schedule));
        setSelectedPlanId(data.schedule.planId);
      }
      setError(null);
      hydrated.current = true;
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setLoading(false);
    }
  }, [t.loadError]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  /* --- Recompute whenever the plot inputs change -------------------- */

  useEffect(() => {
    if (!hydrated.current || !form) return;
    const token = getToken();
    if (!token) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setRecalculating(true);
      try {
        const next = selectedPlanId
          ? await apiGetPlanSchedule(token, selectedPlanId, HORIZON_DAYS)
          : await apiComputeSchedule(token, {
              cropKey: form.cropKey,
              areaAcres: Number(form.areaAcres) || 1,
              sowingDate: form.sowingDate || null,
              method: form.method,
              soilType: form.soilType,
              pumpLph: Number(form.pumpLph) || null,
              horizonDays: HORIZON_DAYS,
            });
        if (!cancelled) {
          setSchedule(next);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : t.loadError);
        }
      } finally {
        if (!cancelled) setRecalculating(false);
      }
    }, 450);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form, selectedPlanId, t.loadError]);

  /* --- Actions ------------------------------------------------------ */

  const patchForm = (patch: Partial<FormState>) => {
    setPlotSaved(false);
    // Editing the inputs moves the farmer off the saved plot onto a quick plan,
    // so the numbers on screen always match the fields above them.
    setSelectedPlanId(null);
    setForm((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const selectPlan = (plan: IrrigationPlan | null) => {
    setPlotSaved(false);
    if (plan === null) {
      setSelectedPlanId(null);
      return;
    }
    setSelectedPlanId(plan.id);
    setForm((prev) => (prev ? formFromPlan(plan, prev) : prev));
  };

  const savePlot = async () => {
    const token = getToken();
    if (!token || !form) return;
    setSavingPlot(true);
    try {
      const created = await apiCreateIrrigationPlan(token, {
        cropKey: form.cropKey,
        areaAcres: Number(form.areaAcres) || 1,
        sowingDate: form.sowingDate || todayISO(),
        method: form.method,
        soilType: form.soilType,
        pumpLph: Number(form.pumpLph) || null,
        isActive: true,
      });
      setPlans((prev) => [created, ...prev]);
      setSelectedPlanId(created.id);
      setPlotSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setSavingPlot(false);
    }
  };

  const removePlan = async (id: string) => {
    if (typeof window !== "undefined" && !window.confirm(t.deletePlot)) return;
    const token = getToken();
    if (!token) return;
    try {
      await apiDeleteIrrigationPlan(token, id);
      setPlans((prev) => prev.filter((p) => p.id !== id));
      if (selectedPlanId === id) setSelectedPlanId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loadError);
    }
  };

  const refreshLog = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    const [list, usage] = await Promise.all([
      apiListIrrigationEvents(token, { limit: 20 }),
      apiGetIrrigationUsage(token),
    ]);
    setEvents(list);
    setMonthTotals(usage);
  }, []);

  const submitLog = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const depth = logForm.waterMm ? Number(logForm.waterMm) : null;
    const hours = logForm.hours ? Number(logForm.hours) : null;
    if (
      (depth === null || Number.isNaN(depth) || depth <= 0) &&
      (hours === null || Number.isNaN(hours) || hours <= 0)
    ) {
      setLogError(t.logNeedValue);
      return;
    }
    const token = getToken();
    if (!token) return;

    setLogSaving(true);
    setLogError(null);
    try {
      await apiLogIrrigation(token, {
        planId: selectedPlanId,
        irrigatedOn: logForm.irrigatedOn || todayISO(),
        waterMm: depth,
        hours,
        method: form?.method ?? null,
        note: logForm.note.trim() || null,
      });
      setLogForm({ ...EMPTY_LOG, irrigatedOn: todayISO() });
      await refreshLog();
      // A fresh watering resets the soil water balance, so re-plan.
      setForm((prev) => (prev ? { ...prev } : prev));
    } catch (err) {
      setLogError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setLogSaving(false);
    }
  };

  const removeEvent = async (id: string) => {
    if (typeof window !== "undefined" && !window.confirm(t.deleteEvent)) return;
    const token = getToken();
    if (!token) return;
    setDeletingEventId(id);
    try {
      await apiDeleteIrrigationEvent(token, id);
      await refreshLog();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setDeletingEventId(null);
    }
  };

  /* --- Derived ------------------------------------------------------ */

  const chartData = useMemo(
    () =>
      (schedule?.days ?? []).map((d) => ({
        label: `${weekday(d.date, lang)} ${new Date(d.date).getDate()}`,
        cropWater: d.cropWaterMm,
        rain: d.rainMm,
        moisture: d.soilMoisturePct,
      })),
    [schedule, lang],
  );

  const stressLine = useMemo(() => {
    if (!schedule) return 50;
    return Math.round((1 - schedule.soil.depletionFraction) * 100);
  }, [schedule]);

  const cropsByCategory = useMemo(() => {
    const groups = new Map<string, CropOption[]>();
    for (const crop of options?.crops ?? []) {
      const list = groups.get(crop.category) ?? [];
      list.push(crop);
      groups.set(crop.category, list);
    }
    return Array.from(groups.entries());
  }, [options]);

  const planLabel = (p: IrrigationPlan) =>
    p.label?.trim() ||
    `${cropName(p.cropKey, p.cropName ?? p.cropKey, lang)} · ${p.areaAcres} ${
      lang === "hi" ? "एकड़" : "ac"
    }`;

  const handleRefresh = () => {
    setRecalculating(true);
    void loadOverview().finally(() => setRecalculating(false));
  };

  /* --- Render ------------------------------------------------------- */

  if (loading) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-sky-600" />
        <p className="text-sm text-slate-500">{t.loading}</p>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <Card className="mx-auto max-w-xl p-6 text-center">
        <Droplets className="mx-auto h-10 w-10 text-sky-600" />
        <p className="mt-3 text-sm font-medium text-slate-700">{t.signIn}</p>
      </Card>
    );
  }

  const next = schedule?.nextIrrigation ?? null;
  const nextVolume = next ? formatVolume(next.liters, lang) : null;
  const savedVolume = schedule
    ? formatVolume(schedule.budget.litersSavedVsFlood, lang)
    : null;
  const monthVolume = formatVolume(monthTotals.liters, lang);
  const lossPct = schedule
    ? Math.round((1 - schedule.method.efficiency) * 100)
    : 0;
  const currentStage = schedule?.stages.find((s) => s.isCurrent) ?? null;
  const mmU = lang === "hi" ? "मिमी" : "mm";
  const hU = lang === "hi" ? "घंटे" : "h";

  return (
    <section className="mx-auto flex max-w-[1600px] flex-col gap-4">
      {/* ---------- 1. Header: one horizontal band ---------- */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-600 text-white">
          <Droplets className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-sky-700">
            {t.eyebrow}
          </p>
          <h1 className="truncate text-xl font-bold text-slate-900 sm:text-2xl">
            {t.title}
          </h1>
          <p className="hidden truncate text-sm text-slate-500 sm:block">
            {t.subtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {schedule ? (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                {schedule.location}
              </span>
              {schedule.current.temperature !== null ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">
                  {Math.round(schedule.current.temperature)}°C ·{" "}
                  {schedule.current.condition}
                </span>
              ) : null}
            </>
          ) : null}
          <Button
            variant="secondary"
            onClick={handleRefresh}
            disabled={recalculating}
            className="px-4 py-2"
          >
            <RefreshCw
              className={cn("h-4 w-4", recalculating && "animate-spin")}
            />
            {recalculating ? t.recalculating : t.refresh}
          </Button>
        </div>
      </div>

      {error ? (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      ) : null}

      {/* ---------- 2. Saved plots: horizontal chip rail ---------- */}
      {plans.length > 0 ? (
        <div className="scroll-slim flex items-center gap-2 overflow-x-auto pb-1">
          <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {t.myPlots}
          </span>
          <button
            type="button"
            onClick={() => selectPlan(null)}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
              selectedPlanId === null
                ? "border-sky-300 bg-sky-100 text-sky-900"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
            )}
          >
            {t.custom}
          </button>
          {plans.map((p) => (
            <span
              key={p.id}
              className={cn(
                "flex shrink-0 items-center gap-1 rounded-full border pl-3 pr-1.5 py-1 text-xs font-semibold transition",
                selectedPlanId === p.id
                  ? "border-sky-300 bg-sky-100 text-sky-900"
                  : "border-slate-200 bg-white text-slate-600",
              )}
            >
              <button type="button" onClick={() => selectPlan(p)}>
                {planLabel(p)}
              </button>
              <button
                type="button"
                onClick={() => removePlan(p.id)}
                aria-label={t.deletePlot}
                className="rounded-full p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      {/* ---------- 3. Plot inputs: a single horizontal bar ---------- */}
      {form ? (
        <Card className="p-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,0.7fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.9fr)_auto] xl:items-end">
            <Field label={t.crop} className="col-span-2 md:col-span-1">
              <select
                value={form.cropKey}
                onChange={(e) => patchForm({ cropKey: e.target.value })}
                className={inputClass}
              >
                {cropsByCategory.map(([category, crops]) => (
                  <optgroup
                    key={category}
                    label={labelFor(CATEGORY_LABELS, category, lang)}
                  >
                    {crops.map((c) => (
                      <option key={c.key} value={c.key}>
                        {cropName(c.key, c.name, lang)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </Field>

            <Field label={t.area}>
              <input
                type="number"
                min="0.1"
                step="0.1"
                value={form.areaAcres}
                onChange={(e) => patchForm({ areaAcres: e.target.value })}
                className={inputClass}
              />
            </Field>

            <Field label={t.sowing}>
              <input
                type="date"
                value={form.sowingDate}
                onChange={(e) => patchForm({ sowingDate: e.target.value })}
                className={inputClass}
              />
            </Field>

            <Field label={t.soil}>
              <select
                value={form.soilType}
                onChange={(e) => patchForm({ soilType: e.target.value })}
                className={inputClass}
              >
                {(options?.soils ?? []).map((s) => (
                  <option key={s} value={s}>
                    {labelFor(SOIL_LABELS, s, lang)}
                  </option>
                ))}
              </select>
            </Field>

            <Field label={t.method}>
              <select
                value={form.method}
                onChange={(e) => patchForm({ method: e.target.value })}
                className={inputClass}
              >
                {(options?.methods ?? []).map((m) => (
                  <option key={m.key} value={m.key}>
                    {labelFor(METHOD_LABELS, m.key, lang)} ·{" "}
                    {Math.round(m.efficiency * 100)}%
                  </option>
                ))}
              </select>
            </Field>

            <Field label={t.pump}>
              <input
                type="number"
                min="100"
                step="500"
                value={form.pumpLph}
                onChange={(e) => patchForm({ pumpLph: e.target.value })}
                className={inputClass}
              />
            </Field>

            <div className="col-span-2 md:col-span-3 xl:col-span-1">
              <Button
                onClick={savePlot}
                disabled={savingPlot || selectedPlanId !== null}
                className="w-full px-4 py-2.5 xl:w-auto"
              >
                {plotSaved && selectedPlanId ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {savingPlot
                  ? t.saving
                  : plotSaved && selectedPlanId
                    ? t.saved
                    : t.savePlot}
              </Button>
            </div>
          </div>
        </Card>
      ) : null}

      {schedule ? (
        <>
          {/* ---------- 4. KPI rail: six across ---------- */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            <StatTile
              icon={CalendarDays}
              label={t.nextIrrigation}
              value={
                next
                  ? whenLabel(next.daysFromNow, t)
                  : fill(t.notNeeded, { n: schedule.budget.days })
              }
              hint={next ? formatDayMonth(next.date, lang) : undefined}
              tone={next ? (next.daysFromNow <= 1 ? "water" : "plain") : "good"}
            />
            <StatTile
              icon={Ruler}
              label={t.applyDepth}
              value={next ? mm(next.waterMm, 0) : "—"}
              unit={next ? (lang === "hi" ? "मिमी" : "mm") : undefined}
              hint={
                next
                  ? `${t.netToRoots}: ${mm(next.netMm, 0)} ${
                      lang === "hi" ? "मिमी" : "mm"
                    }`
                  : undefined
              }
              tone={next ? "water" : "plain"}
            />
            <StatTile
              icon={Timer}
              label={t.pumpTime}
              value={next ? formatHours(next.pumpHours, lang) : "—"}
              unit={next ? (lang === "hi" ? "घंटे" : "h") : undefined}
              tone={next ? "water" : "plain"}
            />
            <StatTile
              icon={Waves}
              label={t.volume}
              value={nextVolume ? nextVolume.value : "—"}
              unit={nextVolume?.unit}
              tone={next ? "water" : "plain"}
            />
            <StatTile
              icon={Gauge}
              label={t.soilMoisture}
              value={
                schedule.current.soilMoisturePct !== null
                  ? String(schedule.current.soilMoisturePct)
                  : "—"
              }
              unit="%"
              hint={`${t.lastWatered}: ${
                schedule.daysSinceLast !== null
                  ? schedule.daysSinceLast === 0
                    ? t.today
                    : fill(t.daysAgo, { n: schedule.daysSinceLast })
                  : t.never
              }`}
              tone={
                (schedule.current.soilMoisturePct ?? 100) < 35 ? "warn" : "plain"
              }
            />
            <StatTile
              icon={TrendingDown}
              label={t.savedVsFlood}
              value={savedVolume ? savedVolume.value : "—"}
              unit={savedVolume?.unit}
              hint={`${labelFor(METHOD_LABELS, schedule.method.key, lang)} · ${Math.round(
                schedule.method.efficiency * 100,
              )}%`}
              tone={schedule.budget.litersSavedVsFlood > 0 ? "good" : "plain"}
            />
          </div>

          {/* ---------- 5. Chart beside the action panel ---------- */}
          <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
            <Card className="p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  {fill(t.balanceTitle, { n: schedule.budget.days })}
                </h2>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span>
                    {fill(t.cropNeed, { n: schedule.budget.days })}:{" "}
                    <strong className="text-slate-800">
                      {mm(schedule.budget.cropWaterMm, 0)} mm
                    </strong>
                  </span>
                  <span>
                    {fill(t.rainCredit, { n: schedule.budget.days })}:{" "}
                    <strong className="text-sky-700">
                      {mm(schedule.budget.rainMm, 0)} mm
                    </strong>
                  </span>
                </div>
              </div>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                {t.balanceHint}
              </p>
              <div className="mt-4 h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartData}
                    margin={{ top: 5, right: 5, left: -18, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      interval={0}
                      angle={-35}
                      textAnchor="end"
                      height={48}
                    />
                    <YAxis
                      yAxisId="left"
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      unit=" mm"
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      unit="%"
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 14,
                        border: "1px solid #e2e8f0",
                        fontSize: 12,
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <ReferenceLine
                      yAxisId="right"
                      y={stressLine}
                      stroke="#f43f5e"
                      strokeDasharray="4 4"
                      label={{
                        value: t.stressLine,
                        position: "insideTopRight",
                        fontSize: 10,
                        fill: "#f43f5e",
                      }}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="cropWater"
                      name={t.cropWater}
                      fill="#16a34a"
                      radius={[4, 4, 0, 0]}
                      barSize={10}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="rain"
                      name={t.rainfall}
                      fill="#0ea5e9"
                      radius={[4, 4, 0, 0]}
                      barSize={10}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="moisture"
                      name={t.moistureLine}
                      stroke="#f59e0b"
                      strokeWidth={2.5}
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <div className="flex flex-col gap-4">
              {/* Next action */}
              <Card className="p-5">
                <h2 className="text-base font-bold text-slate-900">
                  {t.actionTitle}
                </h2>
                {next ? (
                  <>
                    <div className="mt-3 rounded-2xl border border-sky-300 bg-sky-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-sky-700">
                        {t.irrigateOn}
                      </p>
                      <p className="mt-0.5 text-lg font-bold text-sky-950">
                        {whenLabel(next.daysFromNow, t)} ·{" "}
                        {formatDate(next.date, lang)}
                      </p>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <div className="rounded-xl bg-white/70 p-2.5">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            {t.grossToPump}
                          </p>
                          <p className="text-base font-bold text-slate-900">
                            {mm(next.waterMm, 0)} {lang === "hi" ? "मिमी" : "mm"}
                          </p>
                        </div>
                        <div className="rounded-xl bg-white/70 p-2.5">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            {t.netToRoots}
                          </p>
                          <p className="text-base font-bold text-slate-900">
                            {mm(next.netMm, 0)} {lang === "hi" ? "मिमी" : "mm"}
                          </p>
                        </div>
                      </div>
                      <p className="mt-2 text-[11px] text-sky-800">
                        {fill(t.becauseEfficiency, {
                          m: labelFor(METHOD_LABELS, schedule.method.key, lang),
                          p: lossPct,
                        })}
                      </p>
                    </div>
                    <ul className="mt-3 space-y-1.5">
                      {next.reasons
                        .filter((r) => REASON_TEXT[r])
                        .map((r) => (
                          <li
                            key={r}
                            className="flex items-start gap-2 text-xs leading-5 text-slate-600"
                          >
                            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                            {REASON_TEXT[r][lang]}
                          </li>
                        ))}
                    </ul>
                  </>
                ) : (
                  <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                      <p className="font-bold text-emerald-900">
                        {t.noIrrigationTitle}
                      </p>
                    </div>
                    <p className="mt-1.5 text-sm leading-6 text-emerald-900">
                      {fill(t.noIrrigationBody, { n: schedule.budget.days })}
                    </p>
                  </div>
                )}
              </Card>

              {/* Advisories */}
              <Card className="p-5">
                <h2 className="text-base font-bold text-slate-900">
                  {t.advisories}
                </h2>
                <div className="mt-3 space-y-2">
                  {schedule.advisories
                    .filter((a) => ADVISORY_TEXT[a.code])
                    .map((a) => {
                      const tone = SEVERITY_TONE[a.severity];
                      const Icon =
                        a.severity === "low" ? Info : AlertTriangle;
                      return (
                        <div
                          key={a.code}
                          className={cn(
                            "flex items-start gap-2 rounded-2xl border px-3 py-2.5 text-xs leading-5",
                            tone.row,
                          )}
                        >
                          <Icon
                            className={cn("mt-0.5 h-4 w-4 shrink-0", tone.icon)}
                          />
                          <span>
                            {fill(ADVISORY_TEXT[a.code][lang], {
                              v:
                                a.value !== null
                                  ? a.value.toLocaleString(locale(lang), {
                                      maximumFractionDigits: 1,
                                    })
                                  : "",
                            })}
                          </span>
                        </div>
                      );
                    })}
                </div>
                {schedule.crop.tips.length > 0 ? (
                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <Leaf className="h-3.5 w-3.5 text-emerald-600" />
                      {t.cropTips}
                    </p>
                    <ul className="mt-2 space-y-1">
                      {schedule.crop.tips.map((tip) => (
                        <li key={tip} className="text-xs leading-5 text-slate-600">
                          • {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </Card>
            </div>
          </div>
          {/* ---------- 6. Day-by-day: horizontal rail ---------- */}
          <Card className="p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">
                {t.scheduleTitle}
              </h2>
              <p className="text-xs text-slate-500">
                {fill(t.scheduleHint, { n: schedule.days.length })}
              </p>
            </div>
            <div className="scroll-slim mt-4 flex gap-3 overflow-x-auto pb-2">
              {schedule.days.map((d) => {
                const meta = ACTION_META[d.action];
                const ActionIcon = meta.icon;
                const vol = formatVolume(d.liters, lang);
                return (
                  <div
                    key={d.date}
                    className={cn(
                      "flex w-[156px] shrink-0 flex-col rounded-2xl border p-3",
                      meta.tile,
                    )}
                  >
                    <div className="flex items-baseline justify-between gap-1">
                      <p className="text-sm font-bold text-slate-900">
                        {d.dayIndex === 0 ? t.today : weekday(d.date, lang)}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-500">
                        {formatDayMonth(d.date, lang)}
                      </p>
                    </div>

                    <span
                      className={cn(
                        "mt-2 inline-flex items-center gap-1 self-start rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                        meta.chip,
                      )}
                    >
                      <ActionIcon className="h-3 w-3" />
                      {t[meta.labelKey]}
                    </span>

                    {d.action === "irrigate" ? (
                      <div className="mt-2 rounded-xl bg-white/80 p-2">
                        <p className="text-base font-bold leading-tight text-sky-900">
                          {mm(d.waterMm, 0)}{" "}
                          <span className="text-[11px] font-semibold">{mmU}</span>
                        </p>
                        <p className="text-[11px] text-slate-600">
                          {formatHours(d.pumpHours, lang)} {hU} · {vol.value}{" "}
                          {vol.unit}
                        </p>
                      </div>
                    ) : null}

                    <div className="mt-2 space-y-1 text-[11px] text-slate-600">
                      <p className="flex items-center gap-1.5">
                        <Sprout className="h-3 w-3 shrink-0 text-emerald-600" />
                        {mm(d.cropWaterMm)} {mmU}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <CloudRain className="h-3 w-3 shrink-0 text-sky-600" />
                        {mm(d.rainMm)} {mmU}
                        {d.rainChance > 0 ? (
                          <span className="text-slate-400">
                            ({d.rainChance}%)
                          </span>
                        ) : null}
                      </p>
                      {d.tempMax !== null ? (
                        <p className="flex items-center gap-1.5">
                          <Gauge className="h-3 w-3 shrink-0 text-slate-400" />
                          {Math.round(d.tempMax)}°/
                          {d.tempMin !== null ? Math.round(d.tempMin) : "—"}°
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-auto pt-2">
                      <div className="flex items-baseline justify-between text-[10px] font-semibold text-slate-500">
                        <span>{t.left}</span>
                        <span>{d.soilMoisturePct}%</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={cn(
                            "h-full rounded-full",
                            d.soilMoisturePct <= stressLine
                              ? "bg-rose-500"
                              : "bg-sky-500",
                          )}
                          style={{ width: `${d.soilMoisturePct}%` }}
                        />
                      </div>
                      {d.projected ? (
                        <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          {t.projected}
                        </p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* ---------- 7. Crop stage: horizontal timeline ---------- */}
          <Card className="p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Sprout className="h-4 w-4 text-emerald-600" />
                {t.stageTitle} ·{" "}
                {cropName(schedule.crop.key, schedule.crop.name, lang)}
                <Badge className="ml-1 border-sky-200 bg-sky-50 text-sky-800">
                  {labelFor(WATER_NEED_LABELS, schedule.crop.waterNeed, lang)}
                </Badge>
              </h2>
              {currentStage ? (
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span>
                    {t.waterFactor}:{" "}
                    <strong className="text-slate-800">{currentStage.kc}</strong>
                  </span>
                  <span>
                    {t.rootDepth}:{" "}
                    <strong className="text-slate-800">
                      {currentStage.rootDepthCm} cm
                    </strong>
                  </span>
                </div>
              ) : null}
            </div>

            <div className="mt-4 flex gap-1.5">
              {schedule.stages.map((s) => (
                <div
                  key={s.key}
                  style={{ flexGrow: Math.max(1, s.dayTo - s.dayFrom) }}
                  className={cn(
                    "min-w-0 basis-0 rounded-xl border px-3 py-2.5",
                    s.isCurrent
                      ? "border-emerald-300 bg-emerald-50"
                      : "border-slate-200 bg-slate-50",
                  )}
                >
                  <p
                    className={cn(
                      "truncate text-xs font-bold",
                      s.isCurrent ? "text-emerald-900" : "text-slate-700",
                    )}
                  >
                    {t[STAGE_LABEL_KEYS[s.key]]}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    {t.day} {s.dayFrom}–{s.dayTo}
                  </p>
                </div>
              ))}
            </div>

            <div className="relative mt-3 h-2 rounded-full bg-slate-100">
              <div
                className="h-2 rounded-full bg-emerald-500"
                style={{ width: `${schedule.seasonProgressPct}%` }}
              />
              <span
                className="absolute -top-1 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-white bg-emerald-600 shadow"
                style={{ left: `${schedule.seasonProgressPct}%` }}
              />
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>
                {t.sown} · {formatDate(schedule.sowingDate, lang)}
              </span>
              <span className="font-semibold text-slate-700">
                {fill(t.dayOf, {
                  a: schedule.daysAfterSowing,
                  b: schedule.crop.durationDays,
                })}
              </span>
              <span>
                {t.harvest} · {formatDate(schedule.harvestDate, lang)}
              </span>
            </div>
          </Card>

          {/* ---------- 8. Log a watering beside the history ---------- */}
          <div className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
            <Card className="p-5">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Plus className="h-4 w-4 text-sky-600" />
                {t.logTitle}
              </h2>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                {t.logHint}
              </p>
              <form onSubmit={submitLog} className="mt-3">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Field label={t.logDate}>
                    <input
                      type="date"
                      value={logForm.irrigatedOn}
                      onChange={(e) =>
                        setLogForm((p) => ({ ...p, irrigatedOn: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </Field>
                  <Field label={t.logDepth}>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={logForm.waterMm}
                      onChange={(e) =>
                        setLogForm((p) => ({ ...p, waterMm: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </Field>
                  <Field label={t.logHours}>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={logForm.hours}
                      onChange={(e) =>
                        setLogForm((p) => ({ ...p, hours: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </Field>
                  <Field label={t.logNote}>
                    <input
                      type="text"
                      value={logForm.note}
                      placeholder={t.logNotePlaceholder}
                      onChange={(e) =>
                        setLogForm((p) => ({ ...p, note: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </Field>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {next ? (
                    <button
                      type="button"
                      onClick={() =>
                        setLogForm((p) => ({
                          ...p,
                          waterMm: String(Math.round(next.waterMm)),
                        }))
                      }
                      className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 transition hover:bg-sky-100"
                    >
                      {fill(t.logUseAdvice, { n: Math.round(next.waterMm) })}
                    </button>
                  ) : null}
                  <Button
                    type="submit"
                    disabled={logSaving}
                    className="px-4 py-2.5"
                  >
                    {logSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Droplet className="h-4 w-4" />
                    )}
                    {logSaving ? t.saving : t.logSubmit}
                  </Button>
                </div>
                {logError ? (
                  <p className="mt-2 text-xs font-medium text-rose-600">
                    {logError}
                  </p>
                ) : null}
              </form>
            </Card>

            <Card className="p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  {t.historyTitle}
                </h2>
                <span className="text-xs text-slate-500">
                  {t.thisMonth}:{" "}
                  <strong className="text-slate-800">
                    {monthVolume.value} {monthVolume.unit}
                  </strong>{" "}
                  · {formatHours(monthTotals.hours, lang)} {hU} ·{" "}
                  {fill(t.times, { n: monthTotals.count })}
                </span>
              </div>
              {events.length === 0 ? (
                <p className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                  {t.historyEmpty}
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-slate-100">
                  {events.map((e) => {
                    const vol =
                      e.liters !== null ? formatVolume(e.liters, lang) : null;
                    const details = [
                      e.waterMm !== null ? `${mm(e.waterMm, 0)} ${mmU}` : null,
                      e.hours !== null
                        ? `${formatHours(e.hours, lang)} ${hU}`
                        : null,
                      vol ? `${vol.value} ${vol.unit}` : null,
                      e.note,
                    ]
                      .filter(Boolean)
                      .join(" · ");
                    return (
                      <li key={e.id} className="flex items-center gap-3 py-2.5">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                          <Droplet className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {formatDate(e.irrigatedOn, lang)}
                            {e.method
                              ? ` · ${labelFor(METHOD_LABELS, e.method, lang)}`
                              : ""}
                          </p>
                          {details ? (
                            <p className="truncate text-[11px] text-slate-500">
                              {details}
                            </p>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeEvent(e.id)}
                          disabled={deletingEventId === e.id}
                          aria-label={t.deleteEvent}
                          className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                        >
                          {deletingEventId === e.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>
        </>
      ) : null}
    </section>
  );
}
