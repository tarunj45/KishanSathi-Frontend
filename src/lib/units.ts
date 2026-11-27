"use client";

import { useCallback, useSyncExternalStore } from "react";

import type { Lang } from "@/lib/use-language";

/**
 * Land-area unit preference + conversion helpers.
 *
 * The backend stores land in acres (`land_size_acres`). Screens can call
 * `formatArea(acres, lang)` or use `useAreaUnit().format(acres)` to show the
 * farmer's preferred unit. A bigha is not a fixed unit in India - it differs by
 * state - so the farmer picks their state's bigha (or enters a custom size).
 */

export type AreaUnit = "acre" | "hectare" | "bigha";

export const AREA_UNITS: AreaUnit[] = ["acre", "hectare", "bigha"];

export const SQ_M_PER_ACRE = 4046.8564224;
export const SQ_M_PER_HECTARE = 10000;
export const SQ_M_PER_SQ_FT = 0.09290304;

export interface BighaStandard {
  id: string;
  en: string;
  hi: string;
  /** Size of one bigha in square feet (commonly used revenue figure). */
  sqft: number;
}

/**
 * Commonly used bigha sizes by state. Local measures still vary by district
 * and village, so the UI also offers a custom size.
 */
export const BIGHA_STANDARDS: BighaStandard[] = [
  { id: "up", en: "Uttar Pradesh", hi: "उत्तर प्रदेश", sqft: 27000 },
  { id: "rj-pucca", en: "Rajasthan (pucca)", hi: "राजस्थान (पक्का)", sqft: 27225 },
  { id: "rj-kachha", en: "Rajasthan (kachha)", hi: "राजस्थान (कच्चा)", sqft: 17424 },
  { id: "bihar", en: "Bihar", hi: "बिहार", sqft: 27220 },
  { id: "jharkhand", en: "Jharkhand", hi: "झारखंड", sqft: 27211 },
  { id: "mp", en: "Madhya Pradesh", hi: "मध्य प्रदेश", sqft: 12000 },
  { id: "gujarat", en: "Gujarat", hi: "गुजरात", sqft: 17424 },
  { id: "punjab", en: "Punjab", hi: "पंजाब", sqft: 9070 },
  { id: "himachal", en: "Himachal Pradesh", hi: "हिमाचल प्रदेश", sqft: 8712 },
  { id: "uttarakhand", en: "Uttarakhand", hi: "उत्तराखंड", sqft: 6804 },
  { id: "wb", en: "West Bengal", hi: "पश्चिम बंगाल", sqft: 14400 },
  { id: "assam", en: "Assam", hi: "असम", sqft: 14400 },
];

export const CUSTOM_BIGHA = "custom";

export interface UnitPrefs {
  unit: AreaUnit;
  /** A `BIGHA_STANDARDS` id or "custom". */
  bighaStandard: string;
  /** Custom bigha size in square metres (used when bighaStandard = custom). */
  customBighaSqm: number;
}

export const UNITS_KEY = "ks-units";

export const DEFAULT_UNIT_PREFS: UnitPrefs = {
  unit: "acre",
  bighaStandard: "up",
  customBighaSqm: 2529,
};

function sanitize(raw: unknown): UnitPrefs {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Partial<UnitPrefs>;
  const unit = AREA_UNITS.includes(obj.unit as AreaUnit)
    ? (obj.unit as AreaUnit)
    : DEFAULT_UNIT_PREFS.unit;
  const std =
    obj.bighaStandard === CUSTOM_BIGHA ||
    BIGHA_STANDARDS.some((b) => b.id === obj.bighaStandard)
      ? (obj.bighaStandard as string)
      : DEFAULT_UNIT_PREFS.bighaStandard;
  const custom = Number(obj.customBighaSqm);
  return {
    unit,
    bighaStandard: std,
    customBighaSqm:
      Number.isFinite(custom) && custom >= 100 && custom <= 20000
        ? custom
        : DEFAULT_UNIT_PREFS.customBighaSqm,
  };
}

function readInitial(): UnitPrefs {
  if (typeof window === "undefined") return DEFAULT_UNIT_PREFS;
  try {
    const raw = window.localStorage.getItem(UNITS_KEY);
    return raw ? sanitize(JSON.parse(raw)) : DEFAULT_UNIT_PREFS;
  } catch {
    return DEFAULT_UNIT_PREFS;
  }
}

let current: UnitPrefs = DEFAULT_UNIT_PREFS;
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  current = readInitial();
  window.addEventListener("storage", (event) => {
    if (event.key === UNITS_KEY) {
      current = readInitial();
      listeners.forEach((l) => l());
    }
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => current;
const getServerSnapshot = () => DEFAULT_UNIT_PREFS;

export function getUnitPrefs(): UnitPrefs {
  return current;
}

export function setUnitPrefs(patch: Partial<UnitPrefs>) {
  current = sanitize({ ...current, ...patch });
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(UNITS_KEY, JSON.stringify(current));
    } catch {
      /* ignore */
    }
  }
  listeners.forEach((l) => l());
}

export function resetUnitPrefs() {
  current = DEFAULT_UNIT_PREFS;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(UNITS_KEY);
    } catch {
      /* ignore */
    }
  }
  listeners.forEach((l) => l());
}

/* ------------------------------------------------------------------------- */
/* Conversion                                                                */
/* ------------------------------------------------------------------------- */

/** Square metres in one bigha for the given preferences. */
export function bighaSqm(prefs: Pick<UnitPrefs, "bighaStandard" | "customBighaSqm"> = current) {
  if (prefs.bighaStandard === CUSTOM_BIGHA) return prefs.customBighaSqm;
  const std = BIGHA_STANDARDS.find((b) => b.id === prefs.bighaStandard) ?? BIGHA_STANDARDS[0];
  return std.sqft * SQ_M_PER_SQ_FT;
}

/** Square metres in one unit of `unit`. */
export function unitSqm(unit: AreaUnit, prefs: UnitPrefs = current) {
  if (unit === "acre") return SQ_M_PER_ACRE;
  if (unit === "hectare") return SQ_M_PER_HECTARE;
  return bighaSqm(prefs);
}

/** Converts an area value between units. */
export function convertArea(
  value: number,
  from: AreaUnit,
  to: AreaUnit,
  prefs: UnitPrefs = current,
): number {
  if (!Number.isFinite(value)) return NaN;
  if (from === to) return value;
  return (value * unitSqm(from, prefs)) / unitSqm(to, prefs);
}

export const acresTo = (acres: number, to: AreaUnit, prefs: UnitPrefs = current) =>
  convertArea(acres, "acre", to, prefs);

export const toAcres = (value: number, from: AreaUnit, prefs: UnitPrefs = current) =>
  convertArea(value, from, "acre", prefs);

const UNIT_LABELS: Record<AreaUnit, Record<Lang, { one: string; many: string; short: string }>> = {
  acre: {
    en: { one: "acre", many: "acres", short: "ac" },
    hi: { one: "एकड़", many: "एकड़", short: "एकड़" },
  },
  hectare: {
    en: { one: "hectare", many: "hectares", short: "ha" },
    hi: { one: "हेक्टेयर", many: "हेक्टेयर", short: "हे." },
  },
  bigha: {
    en: { one: "bigha", many: "bigha", short: "bigha" },
    hi: { one: "बीघा", many: "बीघा", short: "बीघा" },
  },
};

export function unitLabel(unit: AreaUnit, lang: Lang, plural = true, short = false) {
  const l = UNIT_LABELS[unit][lang];
  if (short) return l.short;
  return plural ? l.many : l.one;
}

export function bighaStandardLabel(id: string, lang: Lang) {
  if (id === CUSTOM_BIGHA) return lang === "hi" ? "अपना माप" : "Custom size";
  const std = BIGHA_STANDARDS.find((b) => b.id === id);
  return std ? std[lang] : id;
}

export interface FormatAreaOptions {
  /** Unit to show; defaults to the saved preference. */
  unit?: AreaUnit;
  /** Maximum decimals (default 2). */
  decimals?: number;
  short?: boolean;
  prefs?: UnitPrefs;
}

/** Formats a number with Indian digit grouping. */
export function formatNumber(value: number, lang: Lang, decimals = 2) {
  return new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Formats an area stored in ACRES in the farmer's preferred unit,
 * e.g. formatArea(2.5, "hi") -> "4 बीघा" (with UP bigha).
 */
export function formatArea(acres: number, lang: Lang, options: FormatAreaOptions = {}) {
  const prefs = options.prefs ?? current;
  const unit = options.unit ?? prefs.unit;
  if (!Number.isFinite(acres)) return "—";
  const value = acresTo(acres, unit, prefs);
  const rounded = Number(value.toFixed(options.decimals ?? 2));
  return `${formatNumber(rounded, lang, options.decimals ?? 2)} ${unitLabel(
    unit,
    lang,
    rounded !== 1,
    options.short,
  )}`;
}

/** Reactive unit preference with bound helpers. */
export function useAreaUnit() {
  const prefs = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const update = useCallback((patch: Partial<UnitPrefs>) => setUnitPrefs(patch), []);
  const format = useCallback(
    (acres: number, lang: Lang, options: Omit<FormatAreaOptions, "prefs"> = {}) =>
      formatArea(acres, lang, { ...options, prefs }),
    [prefs],
  );
  const fromAcres = useCallback((acres: number) => acresTo(acres, prefs.unit, prefs), [prefs]);
  const toAcresValue = useCallback((value: number) => toAcres(value, prefs.unit, prefs), [prefs]);
  return { prefs, unit: prefs.unit, update, format, fromAcres, toAcres: toAcresValue };
}
