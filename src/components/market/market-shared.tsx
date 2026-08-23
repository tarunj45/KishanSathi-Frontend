"use client";

import { Minus, TrendingDown, TrendingUp } from "lucide-react";

import type { MarketRecommendation, MarketTrend } from "@/lib/auth-client";
import type { Lang } from "@/lib/use-language";

export const recTone: Record<
  MarketRecommendation,
  { chip: string; ring: string; dot: string; icon: string }
> = {
  sell: {
    chip: "bg-emerald-100 text-emerald-700 border-emerald-200",
    ring: "border-emerald-300 bg-emerald-50",
    dot: "bg-emerald-500",
    icon: "text-emerald-600",
  },
  hold: {
    chip: "bg-amber-100 text-amber-700 border-amber-200",
    ring: "border-amber-200 bg-amber-50",
    dot: "bg-amber-500",
    icon: "text-amber-600",
  },
  wait: {
    chip: "bg-sky-100 text-sky-700 border-sky-200",
    ring: "border-sky-200 bg-sky-50",
    dot: "bg-sky-500",
    icon: "text-sky-600",
  },
};

export const trendMeta: Record<
  MarketTrend,
  { icon: typeof TrendingUp; className: string; bg: string }
> = {
  up: { icon: TrendingUp, className: "text-emerald-600", bg: "bg-emerald-50" },
  down: { icon: TrendingDown, className: "text-rose-600", bg: "bg-rose-50" },
  flat: { icon: Minus, className: "text-slate-500", bg: "bg-slate-50" },
};

export const recLabel: Record<MarketRecommendation, Record<Lang, string>> = {
  sell: { en: "Sell now", hi: "अभी बेचें" },
  hold: { en: "Hold", hi: "रोकें" },
  wait: { en: "Wait", hi: "रुकें" },
};

export const marketLabels = {
  en: {
    perQuintal: "per quintal",
    vsPrev: "vs previous day",
    modal: "Modal",
    min: "Min",
    max: "Max",
    monthRange: "30-day range",
    monthAvg: "30-day avg",
    weekAvg: "7-day avg",
    lastYear: "Last year",
    yoy: "vs last year",
    advice: "Selling advice",
    bestWindow: "Best time to sell",
    thisYear: "This year (30d)",
    priceLabel: "Price",
    details: "View details",
    hide: "Hide details",
    add: "Add to my crops",
    mandiTitle: "Mandi-wise rates",
    mandiSub: "Live modal rate at each reporting market",
    market: "Market",
    district: "District",
    variety: "Variety",
    noMandis: "No live mandi breakdown available for this crop right now.",
    updated: "Rates for",
    reportingMandis: "reporting mandis",
    liveTag: "Live Agmarknet",
    refTag: "Reference",
    priceBand: "Min–max band",
    modalLine: "Modal price",
  },
  hi: {
    perQuintal: "प्रति क्विंटल",
    vsPrev: "पिछले दिन से",
    modal: "मॉडल",
    min: "न्यूनतम",
    max: "अधिकतम",
    monthRange: "30-दिन सीमा",
    monthAvg: "30-दिन औसत",
    weekAvg: "7-दिन औसत",
    lastYear: "पिछला साल",
    yoy: "पिछले साल से",
    advice: "बेचने की सलाह",
    bestWindow: "बेचने का सही समय",
    thisYear: "इस साल (30दि)",
    priceLabel: "भाव",
    details: "विवरण देखें",
    hide: "विवरण छिपाएं",
    add: "मेरी फसलों में जोड़ें",
    mandiTitle: "मंडी-वार भाव",
    mandiSub: "हर रिपोर्टिंग मंडी का लाइव मॉडल भाव",
    market: "मंडी",
    district: "जिला",
    variety: "किस्म",
    noMandis: "इस फसल के लिए अभी लाइव मंडी विवरण उपलब्ध नहीं है।",
    updated: "भाव तिथि",
    reportingMandis: "रिपोर्टिंग मंडियां",
    liveTag: "लाइव Agmarknet",
    refTag: "संदर्भ",
    priceBand: "न्यूनतम–अधिकतम बैंड",
    modalLine: "मॉडल भाव",
  },
} as const;

/** Format an ISO date (YYYY-MM-DD) to a short readable label. */
export function formatDate(iso: string, lang: "en" | "hi"): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatINR(value: number): string {
  return `₹${value.toLocaleString("en-IN")}`;
}
