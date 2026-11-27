import type { SeasonName, SeasonStatus } from "@/lib/seasons-client";
import type { Lang } from "@/lib/use-language";

/** Shared labels, colours and formatters for the profit calculator screens. */

export const seasonLabel: Record<SeasonName, Record<Lang, string>> = {
  kharif: { en: "Kharif", hi: "खरीफ" },
  rabi: { en: "Rabi", hi: "रबी" },
  zaid: { en: "Zaid", hi: "ज़ायद" },
  perennial: { en: "Perennial", hi: "बारहमासी" },
};

export const statusLabel: Record<SeasonStatus, Record<Lang, string>> = {
  planned: { en: "Planned", hi: "योजना" },
  growing: { en: "Growing", hi: "बढ़ रही" },
  harvested: { en: "Harvested", hi: "कटाई हो गई" },
  sold: { en: "Sold", hi: "बिक गई" },
};

export const statusTone: Record<SeasonStatus, { chip: string; dot: string; bar: string }> = {
  planned: { chip: "bg-slate-100 text-slate-700 border-slate-200", dot: "bg-slate-400", bar: "bg-slate-400" },
  growing: { chip: "bg-lime-100 text-lime-800 border-lime-200", dot: "bg-lime-500", bar: "bg-lime-500" },
  harvested: { chip: "bg-amber-100 text-amber-800 border-amber-200", dot: "bg-amber-500", bar: "bg-amber-500" },
  sold: { chip: "bg-emerald-100 text-emerald-800 border-emerald-200", dot: "bg-emerald-600", bar: "bg-emerald-600" },
};

export const categoryLabel: Record<string, Record<Lang, string>> = {
  seed: { en: "Seed", hi: "बीज" },
  fertilizer: { en: "Fertilizer", hi: "खाद" },
  pesticide: { en: "Pesticide", hi: "कीटनाशक" },
  labour: { en: "Labour", hi: "मज़दूरी" },
  irrigation: { en: "Irrigation", hi: "सिंचाई" },
  equipment: { en: "Equipment", hi: "उपकरण" },
  transport: { en: "Transport", hi: "परिवहन" },
  other: { en: "Other", hi: "अन्य" },
};

export function catLabel(category: string, lang: Lang): string {
  return categoryLabel[category]?.[lang] ?? category.charAt(0).toUpperCase() + category.slice(1);
}

/** Colour per cost category, reused by pie and bar charts. */
export const categoryColor: Record<string, string> = {
  seed: "#16a34a",
  fertilizer: "#0ea5e9",
  pesticide: "#f43f5e",
  labour: "#f59e0b",
  irrigation: "#06b6d4",
  equipment: "#8b5cf6",
  transport: "#64748b",
  other: "#a3a3a3",
};

export function catColor(category: string): string {
  return categoryColor[category] ?? "#94a3b8";
}

export function inr(value: number): string {
  const sign = value < 0 ? "−" : "";
  return `${sign}₹${Math.abs(Math.round(value)).toLocaleString("en-IN")}`;
}

export function pct(value: number | null | undefined): string {
  return value === null || value === undefined ? "—" : `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

export function shortDate(iso: string | null, lang: Lang): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
