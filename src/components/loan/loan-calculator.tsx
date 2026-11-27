"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Calculator,
  CalendarRange,
  CheckCircle2,
  CreditCard,
  Info,
  Loader2,
  Repeat,
  RotateCcw,
  Save,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  LENDER_TYPES,
  LOAN_TYPES,
  apiCalculateLoan,
  apiCreateLoanPlan,
  apiDeleteLoanPlan,
  apiGetLoanSummary,
  apiListLoanPlans,
  apiUpdateLoanPlan,
  type CalculateResult,
  type LenderType,
  type LoanPlan,
  type LoanSummary,
  type LoanType,
} from "@/lib/loan-client";
import { getToken } from "@/lib/use-auth";
import { useLanguage } from "@/lib/use-language";
import { cn } from "@/lib/utils";

import { LoanChart } from "./loan-chart";
import { LoanComparison } from "./loan-comparison";
import {
  MONTH_SHORT,
  TYPE_COLORS,
  formatDate,
  loanStrings,
  rupees,
  todayISO,
} from "./loan-strings";
import { SavedLoans } from "./saved-loans";
import { ScheduleTable } from "./schedule-table";

/** Upper slider bound per structure (backend allows EMI up to 360). */
const TENURE_MAX: Record<LoanType, number> = { emi: 240, kcc: 60, seasonal: 120 };
const TYPE_ICON = { emi: Repeat, kcc: CreditCard, seasonal: CalendarRange } as const;

interface Terms {
  loanType: LoanType;
  principal: number;
  annualRate: number;
  tenureMonths: number;
  startDate: string;
  harvestMonths: number[];
  promptRepayment: boolean;
  kccRate: number;
  kccIncentive: number;
  kccLimit: number;
}

const DEFAULT_TERMS: Terms = {
  loanType: "kcc",
  principal: 200000,
  annualRate: 9.5,
  tenureMonths: 12,
  startDate: todayISO(),
  harvestMonths: [4, 11],
  promptRepayment: true,
  kccRate: 7,
  kccIncentive: 3,
  kccLimit: 300000,
};

interface SaveForm {
  name: string;
  lenderType: LenderType;
  lenderName: string;
  notes: string;
}

const EMPTY_SAVE: SaveForm = { name: "", lenderType: "bank", lenderName: "", notes: "" };

const fieldCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100";

export function LoanCalculator() {
  const { lang } = useLanguage();
  const t = loanStrings[lang];

  const [terms, setTerms] = useState<Terms>(DEFAULT_TERMS);
  const [result, setResult] = useState<CalculateResult | null>(null);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [calculating, setCalculating] = useState(false);

  const [plans, setPlans] = useState<LoanPlan[]>([]);
  const [summary, setSummary] = useState<LoanSummary | null>(null);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [plansError, setPlansError] = useState<string | null>(null);

  const [saveForm, setSaveForm] = useState<SaveForm>(EMPTY_SAVE);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const reqId = useRef(0);
  const topRef = useRef<HTMLDivElement>(null);

  const set = <K extends keyof Terms>(k: K, v: Terms[K]) =>
    setTerms((cur) => ({ ...cur, [k]: v }));

  /* ---------------- Calculation (debounced) ---------------- */
  useEffect(() => {
    const token = getToken();
    if (!token) return;
    if (!terms.principal || terms.principal < 1000) {
      setCalcError(t.calcError);
      return;
    }
    const id = ++reqId.current;
    setCalculating(true);
    const timer = window.setTimeout(async () => {
      try {
        const r = await apiCalculateLoan(token, {
          ...terms,
          startDate: terms.startDate || null,
        });
        if (id === reqId.current) {
          setResult(r);
          setCalcError(null);
        }
      } catch (e) {
        if (id === reqId.current) setCalcError(e instanceof Error ? e.message : t.calcError);
      } finally {
        if (id === reqId.current) setCalculating(false);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [terms, t.calcError]);

  /* ---------------- Saved plans ---------------- */
  const loadPlans = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setLoadingPlans(false);
      return;
    }
    try {
      const [p, s] = await Promise.all([apiListLoanPlans(token), apiGetLoanSummary(token)]);
      setPlans(p);
      setSummary(s);
      setPlansError(null);
    } catch (e) {
      setPlansError(e instanceof Error ? e.message : t.loadError);
    } finally {
      setLoadingPlans(false);
    }
  }, [t.loadError]);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  const switchType = (lt: LoanType) => {
    setTerms((cur) => {
      let tenure = cur.tenureMonths;
      if (lt === "kcc" && tenure > 12) tenure = 12;
      if (lt !== "kcc" && cur.loanType === "kcc" && tenure <= 12) tenure = lt === "emi" ? 36 : 24;
      tenure = Math.min(tenure, TENURE_MAX[lt]);
      return { ...cur, loanType: lt, tenureMonths: tenure };
    });
  };

  const toggleHarvest = (m: number) => {
    setTerms((cur) => {
      const has = cur.harvestMonths.includes(m);
      const next = has ? cur.harvestMonths.filter((x) => x !== m) : [...cur.harvestMonths, m];
      return { ...cur, harvestMonths: next.sort((a, b) => a - b) };
    });
  };

  const startEdit = (p: LoanPlan) => {
    setEditingId(p.id);
    setTerms({
      ...DEFAULT_TERMS,
      loanType: p.loanType,
      principal: p.principal,
      annualRate: p.loanType === "kcc" ? DEFAULT_TERMS.annualRate : p.annualRate,
      kccRate: p.loanType === "kcc" ? p.annualRate : DEFAULT_TERMS.kccRate,
      kccIncentive: p.loanType === "kcc" ? Math.min(3, p.annualRate) : DEFAULT_TERMS.kccIncentive,
      tenureMonths: p.tenureMonths,
      startDate: p.startDate,
      harvestMonths: p.harvestMonths.length ? p.harvestMonths : DEFAULT_TERMS.harvestMonths,
      promptRepayment: p.promptRepayment,
    });
    setSaveForm({
      name: p.name,
      lenderType: p.lenderType,
      lenderName: p.lenderName ?? "",
      notes: p.notes ?? "",
    });
    setSaveMsg(null);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setSaveForm(EMPTY_SAVE);
    setSaveMsg(null);
  };

  const savePlan = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!saveForm.name.trim()) {
      setSaveMsg({ ok: false, text: t.nameError });
      return;
    }
    const token = getToken();
    if (!token) return;
    setSaving(true);
    setSaveMsg(null);
    const input = {
      name: saveForm.name.trim(),
      lenderType: saveForm.lenderType,
      lenderName: saveForm.lenderName.trim() || null,
      loanType: terms.loanType,
      principal: terms.principal,
      // A KCC plan stores the KCC base rate; the incentive is applied on read.
      annualRate: terms.loanType === "kcc" ? terms.kccRate : terms.annualRate,
      tenureMonths: terms.tenureMonths,
      startDate: terms.startDate || todayISO(),
      harvestMonths: terms.harvestMonths,
      promptRepayment: terms.promptRepayment,
      notes: saveForm.notes.trim() || null,
    };
    try {
      if (editingId) await apiUpdateLoanPlan(token, editingId, input);
      else await apiCreateLoanPlan(token, input);
      setSaveMsg({ ok: true, text: t.saved });
      setEditingId(null);
      setSaveForm(EMPTY_SAVE);
      await loadPlans();
    } catch (e) {
      setSaveMsg({ ok: false, text: e instanceof Error ? e.message : t.calcError });
    } finally {
      setSaving(false);
    }
  };

  const deletePlan = async (id: string) => {
    const token = getToken();
    if (!token) return;
    try {
      await apiDeleteLoanPlan(token, id);
      if (editingId === id) cancelEdit();
      await loadPlans();
    } catch (e) {
      setPlansError(e instanceof Error ? e.message : t.loadError);
    }
  };

  const totals = result?.totals;
  const firstPay = result?.schedule.find((r) => r.isPayment);
  const notes = result ? (lang === "hi" ? result.notesHi : result.notesEn) : [];

  return (
    <section ref={topRef} className="mx-auto flex w-full max-w-[1400px] scroll-mt-24 flex-col gap-7">
      {/* ---------------- Header ---------------- */}
      <header className="flex items-center gap-3">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white">
          <Calculator className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{t.title}</h1>
          <p className="text-sm text-slate-500">{t.subtitle}</p>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        {/* ---------------- Inputs ---------------- */}
        <Card className="h-fit p-5 sm:p-6 lg:sticky lg:top-24">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-slate-700">{t.loanType}</legend>
            <div className="grid grid-cols-3 gap-2">
              {LOAN_TYPES.map((lt) => {
                const Icon = TYPE_ICON[lt];
                const active = terms.loanType === lt;
                return (
                  <button
                    key={lt}
                    type="button"
                    aria-pressed={active}
                    onClick={() => switchType(lt)}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-center text-xs font-semibold transition",
                      active
                        ? "border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-100"
                        : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300",
                    )}
                  >
                    <Icon className="h-5 w-5" style={{ color: TYPE_COLORS[lt] }} />
                    {t.typeLabels[lt]}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-slate-500">{t.typeHints[terms.loanType]}</p>
          </fieldset>

          <div className="mt-6 space-y-6">
            <SliderField
              label={t.principal}
              value={terms.principal}
              display={rupees(terms.principal)}
              min={10000}
              max={5000000}
              step={5000}
              onChange={(v) => set("principal", v)}
              inputPrefix="₹"
              inputMax={10000000}
            />

            {terms.loanType === "kcc" ? (
              <div className="space-y-4 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                  {t.kccSettings}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <NumberField label={t.kccRate} suffix="%" value={terms.kccRate} step={0.25} min={0} max={36} onChange={(v) => set("kccRate", v)} />
                  <NumberField label={t.kccIncentive} suffix="%" value={terms.kccIncentive} step={0.25} min={0} max={10} onChange={(v) => set("kccIncentive", v)} />
                  <NumberField label={t.kccLimit} prefix="₹" value={terms.kccLimit} step={10000} min={0} max={10000000} onChange={(v) => set("kccLimit", v)} />
                </div>
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={terms.promptRepayment}
                    onChange={(e) => set("promptRepayment", e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-emerald-600"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-slate-800">{t.promptRepay}</span>
                    <span className="block text-xs text-slate-500">{t.promptRepayHint}</span>
                  </span>
                </label>
                {terms.principal > terms.kccLimit ? (
                  <SliderField
                    label={t.bankRate}
                    value={terms.annualRate}
                    display={`${terms.annualRate}%`}
                    min={0}
                    max={24}
                    step={0.25}
                    onChange={(v) => set("annualRate", v)}
                    inputSuffix="%"
                    inputMax={36}
                  />
                ) : null}
              </div>
            ) : (
              <SliderField
                label={t.rate}
                value={terms.annualRate}
                display={`${terms.annualRate}%`}
                min={0}
                max={24}
                step={0.25}
                onChange={(v) => set("annualRate", v)}
                inputSuffix="%"
                inputMax={36}
              />
            )}

            <SliderField
              label={t.tenure}
              value={terms.tenureMonths}
              display={`${terms.tenureMonths} ${t.months}${terms.tenureMonths >= 12 ? ` (${(terms.tenureMonths / 12).toFixed(terms.tenureMonths % 12 ? 1 : 0)} ${t.years})` : ""}`}
              min={1}
              max={TENURE_MAX[terms.loanType]}
              step={1}
              onChange={(v) => set("tenureMonths", Math.round(v))}
              inputSuffix={t.monthsShort}
              inputMax={terms.loanType === "emi" ? 360 : TENURE_MAX[terms.loanType]}
            />

            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-slate-700">{t.startDate}</span>
              <input
                type="date"
                value={terms.startDate}
                onChange={(e) => set("startDate", e.target.value)}
                className={fieldCls}
              />
            </label>

            {terms.loanType === "seasonal" ? (
              <fieldset>
                <legend className="text-sm font-semibold text-slate-700">{t.harvestMonths}</legend>
                <p className="mb-2 text-xs text-slate-500">{t.harvestHint}</p>
                <div className="grid grid-cols-6 gap-1.5">
                  {MONTH_SHORT[lang].map((m, i) => {
                    const on = terms.harvestMonths.includes(i + 1);
                    return (
                      <button
                        key={m}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleHarvest(i + 1)}
                        className={cn(
                          "rounded-xl border px-1 py-2 text-xs font-semibold transition",
                          on
                            ? "border-amber-400 bg-amber-100 text-amber-900"
                            : "border-slate-200 bg-white text-slate-500 hover:border-amber-300",
                        )}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}

            <button
              type="button"
              onClick={() => {
                setTerms({ ...DEFAULT_TERMS, startDate: todayISO() });
                cancelEdit();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.reset}
            </button>
          </div>
        </Card>

        {/* ---------------- Results ---------------- */}
        <div className="flex min-w-0 flex-col gap-6">
          {calcError ? (
            <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {calcError}
            </div>
          ) : null}

          {!result && !calcError ? (
            <Card className="flex min-h-[300px] items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
            </Card>
          ) : null}

          {result && totals ? (
            <div className={cn("flex flex-col gap-6 transition-opacity", calculating && "opacity-60")}>
              {/* Result cards */}
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                <ResultCard
                  label={result.loanType === "emi" ? t.perPayment : t.firstPayment}
                  value={firstPay ? rupees(firstPay.payment) : "—"}
                  sub={firstPay ? `${t.on} ${formatDate(firstPay.date, lang)}` : undefined}
                  accent
                />
                <ResultCard
                  label={t.totalInterest}
                  value={rupees(totals.totalInterest)}
                  sub={`${t.effectiveRate} ${totals.effectiveAnnualRate}%`}
                />
                <ResultCard
                  label={t.totalPaid}
                  value={rupees(totals.totalPaid)}
                  sub={`${totals.paymentsCount} ${t.payments}`}
                />
                <ResultCard
                  label={t.largestPayment}
                  value={rupees(totals.largestPayment)}
                  sub={totals.lastPaymentDate ? formatDate(totals.lastPaymentDate, lang) : undefined}
                />
              </div>

              {notes.length ? (
                <ul className="space-y-1.5 rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 text-xs text-sky-900">
                  {notes.map((n) => (
                    <li key={n} className="flex gap-2">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      {n}
                    </li>
                  ))}
                </ul>
              ) : null}

              <Card className="p-5 sm:p-6">
                <h2 className="text-lg font-bold text-slate-900">{t.chartTitle}</h2>
                <div className="mt-2">
                  <LoanChart rows={result.schedule} lang={lang} t={t} />
                </div>
              </Card>

              <Card className="p-5 sm:p-6">
                <h2 className="text-lg font-bold text-slate-900">{t.compareTitle}</h2>
                <p className="mb-5 text-sm text-slate-500">{t.compareHint}</p>
                <LoanComparison
                  items={result.comparison}
                  cheapest={result.cheapest}
                  current={result.loanType}
                  lang={lang}
                  t={t}
                  onPick={switchType}
                />
              </Card>

              <Card className="p-5 sm:p-6">
                <h2 className="mb-3 text-lg font-bold text-slate-900">{t.scheduleTitle}</h2>
                <ScheduleTable rows={result.schedule} lang={lang} t={t} />
              </Card>

              {/* Save plan */}
              <Card className={cn("p-5 sm:p-6", editingId && "ring-2 ring-emerald-200")}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {editingId ? t.updateTitle : t.saveTitle}
                    </h2>
                    <p className="text-sm text-slate-500">{t.saveHint}</p>
                  </div>
                  {editingId ? (
                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100"
                    >
                      <X className="h-3.5 w-3.5" />
                      {t.cancelEdit}
                    </button>
                  ) : null}
                </div>
                <form onSubmit={savePlan} className="mt-4 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-600">{t.planName}</span>
                      <input
                        value={saveForm.name}
                        maxLength={120}
                        onChange={(e) => setSaveForm((f) => ({ ...f, name: e.target.value }))}
                        placeholder={t.planNamePlaceholder}
                        className={fieldCls}
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-600">{t.lenderType}</span>
                      <select
                        value={saveForm.lenderType}
                        onChange={(e) =>
                          setSaveForm((f) => ({ ...f, lenderType: e.target.value as LenderType }))
                        }
                        className={fieldCls}
                      >
                        {LENDER_TYPES.map((l) => (
                          <option key={l} value={l}>
                            {t.lenderLabels[l]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-600">{t.lenderName}</span>
                      <input
                        value={saveForm.lenderName}
                        maxLength={120}
                        onChange={(e) => setSaveForm((f) => ({ ...f, lenderName: e.target.value }))}
                        placeholder={t.lenderNamePlaceholder}
                        className={fieldCls}
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-600">{t.notes}</span>
                      <input
                        value={saveForm.notes}
                        maxLength={1000}
                        onChange={(e) => setSaveForm((f) => ({ ...f, notes: e.target.value }))}
                        className={fieldCls}
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {saveMsg ? (
                      <p
                        className={cn(
                          "flex items-center gap-1.5 text-sm font-medium",
                          saveMsg.ok ? "text-emerald-700" : "text-rose-600",
                        )}
                      >
                        {saveMsg.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                        {saveMsg.text}
                      </p>
                    ) : (
                      <span />
                    )}
                    <Button type="submit" disabled={saving || !!calcError}>
                      {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      {saving ? t.saving : editingId ? t.update : t.save}
                    </Button>
                  </div>
                </form>
              </Card>
            </div>
          ) : null}
        </div>
      </div>

      {/* ---------------- Saved loans ---------------- */}
      {loadingPlans ? (
        <Card className="flex min-h-[160px] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        </Card>
      ) : plansError ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          <span>{plansError}</span>
          <button
            type="button"
            onClick={() => {
              setLoadingPlans(true);
              void loadPlans();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold shadow-sm hover:bg-rose-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.retry}
          </button>
        </div>
      ) : (
        <SavedLoans
          plans={plans}
          summary={summary}
          lang={lang}
          t={t}
          editingId={editingId}
          onEdit={startEdit}
          onDelete={deletePlan}
        />
      )}

      <p className="flex items-start gap-2 text-xs text-slate-500">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
        {t.disclaimer}
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Small inputs                                                        */
/* ------------------------------------------------------------------ */

function SliderField({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
  inputPrefix,
  inputSuffix,
  inputMax,
}: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  inputPrefix?: string;
  inputSuffix?: string;
  inputMax: number;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);

  const commit = (raw: string) => {
    const n = Number(raw);
    if (raw === "" || Number.isNaN(n)) {
      setText(String(value));
      return;
    }
    onChange(Math.min(Math.max(n, min === 1 ? 1 : 0), inputMax));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-slate-700">{label}</span>
        <span className="text-sm font-bold text-emerald-700">{display}</span>
      </div>
      <div className="flex items-center gap-3">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={Math.min(Math.max(value, min), max)}
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-2 flex-1 cursor-pointer accent-emerald-600"
          aria-label={label}
        />
        <div className="relative w-32 shrink-0">
          {inputPrefix ? (
            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
              {inputPrefix}
            </span>
          ) : null}
          <input
            inputMode="decimal"
            value={text}
            onChange={(e) => setText(e.target.value.replace(/[^\d.]/g, ""))}
            onBlur={(e) => commit(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit((e.target as HTMLInputElement).value);
            }}
            className={cn(
              "w-full rounded-xl border border-slate-200 bg-white py-2 text-right text-sm font-semibold outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100",
              inputPrefix ? "pl-6" : "pl-2.5",
              inputSuffix ? "pr-9" : "pr-2.5",
            )}
            aria-label={label}
          />
          {inputSuffix ? (
            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
              {inputSuffix}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  step,
  min,
  max,
  prefix,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step: number;
  min: number;
  max: number;
  prefix?: string;
  suffix?: string;
}) {
  return (
    <label className="block space-y-1">
      <span className="block min-h-[2rem] text-[11px] font-semibold leading-tight text-slate-600">
        {label}
      </span>
      <div className="relative">
        {prefix ? (
          <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-xs text-slate-400">
            {prefix}
          </span>
        ) : null}
        <input
          type="number"
          value={value}
          step={step}
          min={min}
          max={max}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (!Number.isNaN(n)) onChange(Math.min(Math.max(n, min), max));
          }}
          className={cn(
            "w-full rounded-xl border border-slate-200 bg-white py-2 text-sm font-semibold outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100",
            prefix ? "pl-5" : "pl-2",
            suffix ? "pr-6" : "pr-2",
          )}
        />
        {suffix ? (
          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400">
            {suffix}
          </span>
        ) : null}
      </div>
    </label>
  );
}

function ResultCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-4",
        accent ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-200 bg-white",
      )}
    >
      <p className={cn("text-xs font-medium", accent ? "text-emerald-100" : "text-slate-500")}>{label}</p>
      <p className={cn("mt-1 text-xl font-bold sm:text-2xl", accent ? "text-white" : "text-slate-900")}>
        {value}
      </p>
      {sub ? (
        <p className={cn("mt-0.5 text-xs", accent ? "text-emerald-100" : "text-slate-500")}>{sub}</p>
      ) : null}
    </div>
  );
}
