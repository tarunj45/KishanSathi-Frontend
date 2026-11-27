"use client";

import { useState } from "react";
import { Loader2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  SEASON_NAMES,
  SEASON_STATUSES,
  type Season,
  type SeasonInput,
  type SeasonName,
  type SeasonStatus,
} from "@/lib/seasons-client";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import { seasonLabel, statusLabel } from "./profit-shared";

const strings = {
  en: {
    addTitle: "Add a crop season",
    editTitle: "Edit season",
    hint: "Tag your expenses with the same crop name so their costs are counted here automatically.",
    crop: "Crop",
    cropPh: "e.g. Wheat",
    season: "Season",
    year: "Year (season starts)",
    area: "Area (acres)",
    status: "Status",
    sowing: "Sowing date",
    expectedHarvest: "Expected harvest",
    expectedYield: "Expected yield (qtl/acre)",
    harvestSection: "Harvest & sale (fill when available)",
    actualHarvest: "Actual harvest date",
    actualYield: "Actual yield (qtl, total)",
    salePrice: "Sale price (₹/qtl)",
    soldQty: "Quantity sold (qtl)",
    notes: "Notes",
    notesPh: "Variety, field, anything to remember",
    save: "Save season",
    saving: "Saving...",
    cancel: "Cancel",
    errCrop: "Please enter the crop name.",
    errArea: "Area must be greater than 0.",
    errYear: "Please enter a valid year.",
    errDates: "Harvest date cannot be before sowing date.",
    errSold: "Quantity sold cannot be more than the actual yield.",
  },
  hi: {
    addTitle: "फसल सीज़न जोड़ें",
    editTitle: "सीज़न बदलें",
    hint: "अपने खर्चों में यही फसल का नाम डालें, ताकि उनकी लागत यहाँ अपने-आप जुड़ जाए।",
    crop: "फसल",
    cropPh: "जैसे गेहूँ (Wheat)",
    season: "सीज़न",
    year: "वर्ष (सीज़न शुरू)",
    area: "क्षेत्रफल (एकड़)",
    status: "स्थिति",
    sowing: "बुवाई की तारीख",
    expectedHarvest: "अनुमानित कटाई",
    expectedYield: "अनुमानित उपज (क्विंटल/एकड़)",
    harvestSection: "कटाई और बिक्री (उपलब्ध होने पर भरें)",
    actualHarvest: "वास्तविक कटाई की तारीख",
    actualYield: "वास्तविक उपज (कुल क्विंटल)",
    salePrice: "बिक्री भाव (₹/क्विंटल)",
    soldQty: "बेची गई मात्रा (क्विंटल)",
    notes: "टिप्पणी",
    notesPh: "किस्म, खेत, कोई भी याद रखने वाली बात",
    save: "सीज़न सहेजें",
    saving: "सहेजा जा रहा है...",
    cancel: "रद्द करें",
    errCrop: "कृपया फसल का नाम लिखें।",
    errArea: "क्षेत्रफल 0 से अधिक होना चाहिए।",
    errYear: "कृपया सही वर्ष लिखें।",
    errDates: "कटाई की तारीख बुवाई से पहले नहीं हो सकती।",
    errSold: "बेची गई मात्रा वास्तविक उपज से अधिक नहीं हो सकती।",
  },
} as const;

const inputClass =
  "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100";

interface FormState {
  crop: string;
  season: SeasonName;
  year: string;
  areaAcres: string;
  status: SeasonStatus;
  sowingDate: string;
  expectedHarvestDate: string;
  expectedYieldQtlPerAcre: string;
  actualHarvestDate: string;
  actualYieldQtl: string;
  salePricePerQtl: string;
  quantitySoldQtl: string;
  notes: string;
}

function initial(season: Season | null, defaultCrop?: string): FormState {
  const s = (v: number | null) => (v === null ? "" : String(v));
  if (!season) {
    return {
      crop: defaultCrop ?? "",
      season: "rabi",
      year: String(new Date().getFullYear()),
      areaAcres: "",
      status: "planned",
      sowingDate: "",
      expectedHarvestDate: "",
      expectedYieldQtlPerAcre: "",
      actualHarvestDate: "",
      actualYieldQtl: "",
      salePricePerQtl: "",
      quantitySoldQtl: "",
      notes: "",
    };
  }
  return {
    crop: season.crop,
    season: season.season,
    year: String(season.year),
    areaAcres: String(season.areaAcres),
    status: season.status,
    sowingDate: season.sowingDate ?? "",
    expectedHarvestDate: season.expectedHarvestDate ?? "",
    expectedYieldQtlPerAcre: s(season.expectedYieldQtlPerAcre),
    actualHarvestDate: season.actualHarvestDate ?? "",
    actualYieldQtl: s(season.actualYieldQtl),
    salePricePerQtl: s(season.salePricePerQtl),
    quantitySoldQtl: s(season.quantitySoldQtl),
    notes: season.notes ?? "",
  };
}

const optNum = (v: string): number | null => (v.trim() === "" ? null : Number(v));

interface SeasonFormProps {
  lang: Lang;
  season: Season | null;
  defaultCrop?: string;
  onCancel: () => void;
  onSubmit: (input: SeasonInput) => Promise<void>;
}

/** Create / edit form for a crop season, with light client-side validation. */
export function SeasonForm({ lang, season, defaultCrop, onCancel, onSubmit }: SeasonFormProps) {
  const t = strings[lang];
  const [f, setF] = useState<FormState>(() => initial(season, defaultCrop));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((prev) => ({ ...prev, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const year = Number(f.year);
    const area = Number(f.areaAcres);
    if (!f.crop.trim()) return setError(t.errCrop);
    if (!(area > 0)) return setError(t.errArea);
    if (!(year >= 2000 && year <= 2100)) return setError(t.errYear);
    if (
      f.sowingDate &&
      ((f.expectedHarvestDate && f.expectedHarvestDate < f.sowingDate) ||
        (f.actualHarvestDate && f.actualHarvestDate < f.sowingDate))
    ) {
      return setError(t.errDates);
    }
    const actualYield = optNum(f.actualYieldQtl);
    const sold = optNum(f.quantitySoldQtl);
    if (actualYield !== null && sold !== null && sold > actualYield) return setError(t.errSold);

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        crop: f.crop.trim(),
        season: f.season,
        year,
        areaAcres: area,
        status: f.status,
        sowingDate: f.sowingDate || null,
        expectedHarvestDate: f.expectedHarvestDate || null,
        expectedYieldQtlPerAcre: optNum(f.expectedYieldQtlPerAcre),
        actualHarvestDate: f.actualHarvestDate || null,
        actualYieldQtl: actualYield,
        salePricePerQtl: optNum(f.salePricePerQtl),
        quantitySoldQtl: sold,
        notes: f.notes.trim() || null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{season ? t.editTitle : t.addTitle}</h3>
          <p className="mt-0.5 text-xs text-slate-500">{t.hint}</p>
        </div>
        <button type="button" onClick={onCancel} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" aria-label={t.cancel}>
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={submit} className="mt-4 space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-medium text-slate-600">
            {t.crop}
            <input value={f.crop} maxLength={80} placeholder={t.cropPh} onChange={(e) => set("crop", e.target.value)} className={inputClass} required />
          </label>
          <label className="text-xs font-medium text-slate-600">
            {t.season}
            <select value={f.season} onChange={(e) => set("season", e.target.value as SeasonName)} className={inputClass}>
              {SEASON_NAMES.map((s) => (
                <option key={s} value={s}>{seasonLabel[s][lang]}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium text-slate-600">
            {t.year}
            <input type="number" min={2000} max={2100} value={f.year} onChange={(e) => set("year", e.target.value)} className={inputClass} />
          </label>
          <label className="text-xs font-medium text-slate-600">
            {t.area}
            <input type="number" min={0.01} step="0.01" inputMode="decimal" value={f.areaAcres} onChange={(e) => set("areaAcres", e.target.value)} className={inputClass} required />
          </label>
          <label className="text-xs font-medium text-slate-600">
            {t.status}
            <select value={f.status} onChange={(e) => set("status", e.target.value as SeasonStatus)} className={inputClass}>
              {SEASON_STATUSES.map((s) => (
                <option key={s} value={s}>{statusLabel[s][lang]}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium text-slate-600">
            {t.sowing}
            <input type="date" value={f.sowingDate} onChange={(e) => set("sowingDate", e.target.value)} className={inputClass} />
          </label>
          <label className="text-xs font-medium text-slate-600">
            {t.expectedHarvest}
            <input type="date" value={f.expectedHarvestDate} onChange={(e) => set("expectedHarvestDate", e.target.value)} className={inputClass} />
          </label>
          <label className="text-xs font-medium text-slate-600">
            {t.expectedYield}
            <input type="number" min={0} step="0.1" inputMode="decimal" value={f.expectedYieldQtlPerAcre} onChange={(e) => set("expectedYieldQtlPerAcre", e.target.value)} className={inputClass} />
          </label>
        </div>

        <fieldset className={cn("rounded-2xl border border-dashed border-slate-200 p-3", (f.status === "harvested" || f.status === "sold") && "border-emerald-300 bg-emerald-50/40")}>
          <legend className="px-1 text-xs font-semibold text-slate-600">{t.harvestSection}</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs font-medium text-slate-600">
              {t.actualHarvest}
              <input type="date" value={f.actualHarvestDate} max={new Date().toISOString().slice(0, 10)} onChange={(e) => set("actualHarvestDate", e.target.value)} className={inputClass} />
            </label>
            <label className="text-xs font-medium text-slate-600">
              {t.actualYield}
              <input type="number" min={0} step="0.1" inputMode="decimal" value={f.actualYieldQtl} onChange={(e) => set("actualYieldQtl", e.target.value)} className={inputClass} />
            </label>
            <label className="text-xs font-medium text-slate-600">
              {t.salePrice}
              <input type="number" min={0} step="1" inputMode="decimal" value={f.salePricePerQtl} onChange={(e) => set("salePricePerQtl", e.target.value)} className={inputClass} />
            </label>
            <label className="text-xs font-medium text-slate-600">
              {t.soldQty}
              <input type="number" min={0} step="0.1" inputMode="decimal" value={f.quantitySoldQtl} onChange={(e) => set("quantitySoldQtl", e.target.value)} className={inputClass} />
            </label>
          </div>
        </fieldset>

        <label className="block text-xs font-medium text-slate-600">
          {t.notes}
          <textarea value={f.notes} maxLength={1000} rows={2} placeholder={t.notesPh} onChange={(e) => set("notes", e.target.value)} className={inputClass} />
        </label>

        {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={onCancel}>{t.cancel}</Button>
          <Button type="submit" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {saving ? t.saving : t.save}
          </Button>
        </div>
      </form>
    </Card>
  );
}
