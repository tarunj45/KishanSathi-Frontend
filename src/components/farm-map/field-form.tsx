"use client";

import { Loader2, PenLine, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

import { formatAcres, SQ_M_PER_ACRE, SQ_M_PER_HECTARE } from "./geo";
import {
  IRRIGATION_LABELS,
  labelOf,
  SOIL_LABELS,
  type FarmMapStrings,
} from "./strings";

export interface FieldFormState {
  id: string | null;
  name: string;
  crop: string;
  soilType: string;
  irrigation: string;
  color: string;
  notes: string;
}

interface FieldFormProps {
  form: FieldFormState;
  onChange: (next: FieldFormState) => void;
  areaSqM: number;
  soilTypes: string[];
  irrigationTypes: string[];
  colors: string[];
  saving: boolean;
  error: string | null;
  lang: Lang;
  t: FarmMapStrings;
  onSubmit: () => void;
  onCancel: () => void;
  onRedraw: () => void;
}

const inputCls =
  "w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

/** Save / edit form shown after a field boundary is finished. */
export function FieldForm({
  form,
  onChange,
  areaSqM,
  soilTypes,
  irrigationTypes,
  colors,
  saving,
  error,
  lang,
  t,
  onSubmit,
  onCancel,
  onRedraw,
}: FieldFormProps) {
  const set = <K extends keyof FieldFormState>(key: K, value: FieldFormState[K]) =>
    onChange({ ...form, [key]: value });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {form.id ? t.saveTitleEdit : t.saveTitleNew}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            {t.liveArea}:{" "}
            <span className="font-semibold text-emerald-700">
              {formatAcres(areaSqM / SQ_M_PER_ACRE)} {t.acres}
            </span>{" "}
            · {(areaSqM / SQ_M_PER_HECTARE).toFixed(2)} {t.hectares}
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          aria-label={t.cancel}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-slate-700">{t.name}</span>
        <input
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
          maxLength={80}
          placeholder={t.namePlaceholder}
          className={inputCls}
          autoFocus
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-slate-700">{t.crop}</span>
        <input
          value={form.crop}
          onChange={(e) => set("crop", e.target.value)}
          maxLength={80}
          placeholder={t.cropPlaceholder}
          className={inputCls}
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">{t.soil}</span>
          <select
            value={form.soilType}
            onChange={(e) => set("soilType", e.target.value)}
            className={inputCls}
          >
            <option value="">{t.none}</option>
            {soilTypes.map((s) => (
              <option key={s} value={s}>
                {labelOf(SOIL_LABELS, s, lang)}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">
            {t.irrigation}
          </span>
          <select
            value={form.irrigation}
            onChange={(e) => set("irrigation", e.target.value)}
            className={inputCls}
          >
            <option value="">{t.none}</option>
            {irrigationTypes.map((s) => (
              <option key={s} value={s}>
                {labelOf(IRRIGATION_LABELS, s, lang)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-slate-700">
          {t.colour}
        </legend>
        <div className="flex flex-wrap gap-2">
          {colors.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => set("color", c)}
              aria-label={c}
              aria-pressed={form.color === c}
              className={cn(
                "h-8 w-8 rounded-full border-2 transition",
                form.color === c
                  ? "scale-110 border-slate-900 ring-2 ring-offset-2 ring-slate-300"
                  : "border-white shadow",
              )}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </fieldset>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-slate-700">{t.notes}</span>
        <textarea
          value={form.notes}
          onChange={(e) => set("notes", e.target.value)}
          maxLength={1000}
          rows={2}
          placeholder={t.notesPlaceholder}
          className={cn(inputCls, "resize-none")}
        />
      </label>

      {error ? (
        <p className="rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={saving} className="flex-1">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {saving ? t.saving : t.save}
        </Button>
        <Button type="button" variant="secondary" onClick={onRedraw}>
          <PenLine className="h-4 w-4" />
          {t.redraw}
        </Button>
      </div>
    </form>
  );
}
