"use client";

import {
  CalendarDays,
  ClipboardList,
  Eye,
  FlaskConical,
  Info,
  Loader2,
  Pencil,
  Save,
  Sparkles,
  Sprout,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  apiAnalyzeSoil,
  apiCreateSoilTest,
  apiDeleteSoilTest,
  apiGetSoilCrops,
  apiGetSoilReport,
  apiListSoilTests,
  apiUpdateSoilTest,
  type SoilAnalysis,
  type SoilCrop,
  type SoilTest,
  type SoilValuesInput,
} from "@/lib/soil-client";
import { getToken } from "@/lib/use-auth";
import { useLanguage, type Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

import { SoilResult, scoreColor } from "./soil-result";
import {
  MICRO_FIELDS,
  PRIMARY_FIELDS,
  SECONDARY_FIELDS,
  soilStrings,
  type SoilFieldDef,
} from "./soil-strings";
import { SoilTrendPanel } from "./soil-trend";

/* ------------------------------------------------------------------ */
/* Form state                                                          */
/* ------------------------------------------------------------------ */

type NumKey = SoilFieldDef["key"];

interface FormState {
  id: string | null;
  fieldName: string;
  sampleDate: string;
  labName: string;
  areaAcres: string;
  plannedCrop: string;
  notes: string;
  values: Record<NumKey, string>;
}

const NUM_KEYS: NumKey[] = [
  "nitrogen",
  "phosphorus",
  "potassium",
  "ph",
  "ec",
  "organicCarbon",
  "sulphur",
  "zinc",
  "iron",
  "manganese",
  "copper",
  "boron",
];
const REQUIRED: NumKey[] = ["nitrogen", "phosphorus", "potassium", "ph", "ec", "organicCarbon"];

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function emptyForm(): FormState {
  return {
    id: null,
    fieldName: "",
    sampleDate: todayISO(),
    labName: "",
    areaAcres: "1",
    plannedCrop: "",
    notes: "",
    values: Object.fromEntries(NUM_KEYS.map((k) => [k, ""])) as Record<NumKey, string>,
  };
}

function formFromTest(t: SoilTest): FormState {
  const values = Object.fromEntries(
    NUM_KEYS.map((k) => {
      const v = t[k];
      return [k, v == null ? "" : String(v)];
    }),
  ) as Record<NumKey, string>;
  return {
    id: t.id,
    fieldName: t.fieldName,
    sampleDate: t.sampleDate,
    labName: t.labName ?? "",
    areaAcres: String(t.areaAcres),
    plannedCrop: t.plannedCrop ?? "",
    notes: t.notes ?? "",
    values,
  };
}

function toValues(f: FormState): SoilValuesInput | null {
  const parse = (s: string) => (s.trim() === "" ? null : Number(s));
  for (const k of REQUIRED) {
    const v = parse(f.values[k]);
    if (v == null || Number.isNaN(v)) return null;
  }
  const opt = (k: NumKey) => {
    const v = parse(f.values[k]);
    return v == null || Number.isNaN(v) ? null : v;
  };
  return {
    areaAcres: Number(f.areaAcres) > 0 ? Number(f.areaAcres) : 1,
    plannedCrop: f.plannedCrop || null,
    nitrogen: Number(f.values.nitrogen),
    phosphorus: Number(f.values.phosphorus),
    potassium: Number(f.values.potassium),
    ph: Number(f.values.ph),
    ec: Number(f.values.ec),
    organicCarbon: Number(f.values.organicCarbon),
    sulphur: opt("sulphur"),
    zinc: opt("zinc"),
    iron: opt("iron"),
    manganese: opt("manganese"),
    copper: opt("copper"),
    boron: opt("boron"),
  };
}

function formatDate(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100";

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

function NumberField({
  def,
  value,
  onChange,
  lang,
  required,
}: {
  def: SoilFieldDef;
  value: string;
  onChange: (v: string) => void;
  lang: Lang;
  required?: boolean;
}) {
  const [tip, setTip] = useState(false);
  return (
    <label className="block">
      <span className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-700">
        {def.label[lang]}
        {required ? <span className="text-rose-500">*</span> : null}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            setTip((s) => !s);
          }}
          onMouseEnter={() => setTip(true)}
          onMouseLeave={() => setTip(false)}
          className="relative text-slate-400 hover:text-emerald-600"
          aria-label="info"
        >
          <Info className="h-3.5 w-3.5" />
          {tip ? (
            <span className="absolute left-1/2 top-5 z-20 w-56 -translate-x-1/2 rounded-xl bg-slate-900 px-3 py-2 text-left text-[11px] font-normal leading-snug text-white shadow-lg">
              {def.tip[lang]}
            </span>
          ) : null}
        </button>
      </span>
      <div className="relative">
        <input
          type="number"
          inputMode="decimal"
          min={0}
          max={def.max}
          step={def.step}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(inputCls, def.unit ? "pr-14" : "")}
        />
        {def.unit ? (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px] text-slate-400">
            {def.unit}
          </span>
        ) : null}
      </div>
    </label>
  );
}

function GroupTitle({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <div className="mb-3 mt-5 first:mt-0">
      <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">{children}</p>
      {hint ? <p className="text-[11px] text-slate-500">{hint}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

export function SoilHealthAnalyzer() {
  const { lang } = useLanguage();
  const t = soilStrings[lang];

  const [crops, setCrops] = useState<SoilCrop[]>([]);
  const [example, setExample] = useState<Record<string, string | number> | null>(null);
  const [tests, setTests] = useState<SoilTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<SoilAnalysis | null>(null);
  const [analysisArea, setAnalysisArea] = useState(1);
  const [busy, setBusy] = useState<"analyze" | "save" | null>(null);
  const [rowBusy, setRowBusy] = useState<string | null>(null);
  const [trendKey, setTrendKey] = useState(0);
  const resultRef = useRef<HTMLDivElement>(null);

  const refreshTests = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    const list = await apiListSoilTests(token);
    setTests(list);
    setTrendKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiGetSoilCrops();
        if (cancelled) return;
        setCrops(res.crops);
        setExample(res.example);
        if (getToken()) await refreshTests();
        setLoadError(null);
      } catch (err) {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : t.loadError);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshTests, t.loadError]);

  const setValue = (k: NumKey, v: string) =>
    setForm((f) => ({ ...f, values: { ...f.values, [k]: v } }));

  const fillExample = () => {
    if (!example) return;
    const values = { ...emptyForm().values };
    for (const k of NUM_KEYS) {
      if (example[k] != null) values[k] = String(example[k]);
    }
    setForm((f) => ({
      ...f,
      fieldName: String(example.fieldName ?? ""),
      labName: String(example.labName ?? ""),
      areaAcres: String(example.areaAcres ?? "1"),
      plannedCrop: String(example.plannedCrop ?? ""),
      values,
    }));
    setFormError(null);
  };

  const scrollToResult = () => {
    requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const handleAnalyze = async () => {
    const token = getToken();
    if (!token) {
      setFormError(t.signIn);
      return;
    }
    const values = toValues(form);
    if (!values) {
      setFormError(t.required);
      return;
    }
    setBusy("analyze");
    setFormError(null);
    setNotice(null);
    try {
      const res = await apiAnalyzeSoil(token, values);
      setAnalysis(res);
      setAnalysisArea(values.areaAcres);
      scrollToResult();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setBusy(null);
    }
  };

  const handleSave = async () => {
    const token = getToken();
    if (!token) {
      setFormError(t.signIn);
      return;
    }
    const values = toValues(form);
    if (!values) {
      setFormError(t.required);
      return;
    }
    if (!form.fieldName.trim()) {
      setFormError(t.fieldRequired);
      return;
    }
    setBusy("save");
    setFormError(null);
    setNotice(null);
    const payload = {
      ...values,
      fieldName: form.fieldName.trim(),
      sampleDate: form.sampleDate || null,
      labName: form.labName.trim() || null,
      notes: form.notes.trim() || null,
    };
    try {
      const report = form.id
        ? await apiUpdateSoilTest(token, form.id, payload)
        : await apiCreateSoilTest(token, payload);
      setAnalysis(report.analysis);
      setAnalysisArea(report.test.areaAcres);
      setForm(formFromTest(report.test));
      setNotice(t.saved);
      await refreshTests();
      scrollToResult();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setBusy(null);
    }
  };

  const viewReport = async (test: SoilTest, edit: boolean) => {
    const token = getToken();
    if (!token) return;
    setRowBusy(test.id);
    try {
      const report = await apiGetSoilReport(token, test.id);
      setAnalysis(report.analysis);
      setAnalysisArea(report.test.areaAcres);
      const next = formFromTest(report.test);
      setForm(edit ? next : { ...next, id: null });
      setNotice(null);
      setFormError(null);
      if (edit) window.scrollTo({ top: 0, behavior: "smooth" });
      else scrollToResult();
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setRowBusy(null);
    }
  };

  const deleteTest = async (test: SoilTest) => {
    if (!window.confirm(t.deleteConfirm)) return;
    const token = getToken();
    if (!token) return;
    setRowBusy(test.id);
    try {
      await apiDeleteSoilTest(token, test.id);
      if (form.id === test.id) setForm(emptyForm());
      await refreshTests();
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setRowBusy(null);
    }
  };

  const cropName = (key: string | null) => {
    if (!key) return "—";
    const c = crops.find((x) => x.key === key);
    return c ? (lang === "hi" ? c.nameHi : c.name) : key;
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-[1400px] flex-col gap-6">
      {/* ---------------- Header ---------------- */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white">
            <FlaskConical className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{t.title}</h1>
            <p className="text-sm text-slate-500">{t.subtitle}</p>
          </div>
        </div>
        <p className="text-sm text-slate-500">
          <span className="font-semibold text-slate-900">{tests.length}</span> {t.testsSaved}
        </p>
      </header>

      {loadError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {loadError}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
        {/* ---------------- Form ---------------- */}
        <Card className="p-4 sm:p-6 lg:sticky lg:top-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{form.id ? t.formEditTitle : t.formTitle}</h2>
              <p className="mt-0.5 text-xs text-slate-500">{t.formHint}</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={fillExample}
                disabled={!example}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t.example}
              </button>
              <button
                type="button"
                onClick={() => {
                  setForm(emptyForm());
                  setFormError(null);
                  setNotice(null);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <X className="h-3.5 w-3.5" />
                {t.clear}
              </button>
            </div>
          </div>

          <form
            className="mt-4"
            onSubmit={(e) => {
              e.preventDefault();
              void handleAnalyze();
            }}
          >
            <GroupTitle>{t.groupDetails}</GroupTitle>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-semibold text-slate-700">{t.fieldName}</span>
                <input
                  value={form.fieldName}
                  maxLength={120}
                  onChange={(e) => setForm({ ...form, fieldName: e.target.value })}
                  placeholder={t.fieldNamePh}
                  className={inputCls}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">{t.crop}</span>
                <select
                  value={form.plannedCrop}
                  onChange={(e) => setForm({ ...form, plannedCrop: e.target.value })}
                  className={inputCls}
                >
                  <option value="">{t.cropNone}</option>
                  {crops.map((c) => (
                    <option key={c.key} value={c.key}>
                      {lang === "hi" ? c.nameHi : c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">{t.area}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0.01}
                  step="0.01"
                  value={form.areaAcres}
                  onChange={(e) => setForm({ ...form, areaAcres: e.target.value })}
                  className={inputCls}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">{t.sampleDate}</span>
                <input
                  type="date"
                  max={todayISO()}
                  value={form.sampleDate}
                  onChange={(e) => setForm({ ...form, sampleDate: e.target.value })}
                  className={inputCls}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">{t.labName}</span>
                <input
                  value={form.labName}
                  maxLength={160}
                  onChange={(e) => setForm({ ...form, labName: e.target.value })}
                  placeholder={t.labNamePh}
                  className={inputCls}
                />
              </label>
            </div>

            <GroupTitle>{t.groupPrimary}</GroupTitle>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {PRIMARY_FIELDS.map((d) => (
                <NumberField key={d.key} def={d} value={form.values[d.key]} onChange={(v) => setValue(d.key, v)} lang={lang} required />
              ))}
            </div>

            <GroupTitle>{t.groupSecondary}</GroupTitle>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {SECONDARY_FIELDS.map((d) => (
                <NumberField key={d.key} def={d} value={form.values[d.key]} onChange={(v) => setValue(d.key, v)} lang={lang} required />
              ))}
            </div>

            <GroupTitle hint={t.microHint}>{t.groupMicro}</GroupTitle>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {MICRO_FIELDS.map((d) => (
                <NumberField key={d.key} def={d} value={form.values[d.key]} onChange={(v) => setValue(d.key, v)} lang={lang} />
              ))}
            </div>

            <label className="mt-4 block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">{t.notes}</span>
              <textarea
                rows={2}
                maxLength={1000}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder={t.notesPh}
                className={inputCls}
              />
            </label>

            {formError ? (
              <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{formError}</p>
            ) : null}
            {notice ? (
              <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>
            ) : null}

            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Button type="submit" disabled={busy !== null} className="flex-1">
                {busy === "analyze" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FlaskConical className="h-4 w-4" />}
                {busy === "analyze" ? t.analyzing : t.analyze}
              </Button>
              <Button type="button" variant="secondary" disabled={busy !== null} onClick={() => void handleSave()} className="flex-1">
                {busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {busy === "save" ? t.saving : form.id ? t.saveChanges : t.save}
              </Button>
            </div>
            {form.id ? (
              <button
                type="button"
                onClick={() => setForm({ ...form, id: null })}
                className="mt-2 w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-700"
              >
                {t.cancelEdit}
              </button>
            ) : null}
          </form>
        </Card>

        {/* ---------------- Result ---------------- */}
        <div ref={resultRef} className="scroll-mt-4">
          {analysis ? (
            <SoilResult analysis={analysis} t={t} lang={lang} areaAcres={analysisArea} />
          ) : (
            <Card className="flex min-h-[320px] flex-col items-center justify-center gap-3 p-8 text-center">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <Sprout className="h-7 w-7" />
              </span>
              <h2 className="text-lg font-bold text-slate-900">{t.resultTitle}</h2>
              <p className="max-w-md text-sm text-slate-500">{t.emptyResult}</p>
              <button
                type="button"
                onClick={fillExample}
                disabled={!example}
                className="mt-1 inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                <Sparkles className="h-4 w-4" />
                {t.example}
              </button>
            </Card>
          )}
        </div>
      </div>

      {/* ---------------- Saved tests ---------------- */}
      <Card className="p-4 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <ClipboardList className="h-5 w-5 text-emerald-600" />
          {t.savedTitle}
        </h2>
        {tests.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            {t.savedEmpty}
          </p>
        ) : (
          <ul className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {tests.map((test) => (
              <li
                key={test.id}
                className={cn(
                  "flex items-center gap-3 rounded-2xl border p-3",
                  form.id === test.id ? "border-emerald-400 bg-emerald-50/40" : "border-slate-200",
                )}
              >
                <span
                  className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: scoreColor(test.score) }}
                >
                  <span className="text-base font-bold leading-none">{test.score}</span>
                  <span className="text-[10px] font-semibold">{test.grade}</span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{test.fieldName}</p>
                  <p className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3 w-3" />
                      {formatDate(test.sampleDate, lang)}
                    </span>
                    <span>· {cropName(test.plannedCrop)}</span>
                    <span>
                      · {test.areaAcres} {t.acres}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    N {test.nitrogen} · P {test.phosphorus} · K {test.potassium} · pH {test.ph}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                  {rowBusy === test.id ? (
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                  ) : (
                    <>
                      <button
                        type="button"
                        title={t.view}
                        aria-label={t.view}
                        onClick={() => void viewReport(test, false)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        title={t.edit}
                        aria-label={t.edit}
                        onClick={() => void viewReport(test, true)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-sky-50 hover:text-sky-700"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        title={t.del}
                        aria-label={t.del}
                        onClick={() => void deleteTest(test)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* ---------------- Trend ---------------- */}
      <SoilTrendPanel t={t} lang={lang} refreshKey={trendKey} />
    </section>
  );
}
