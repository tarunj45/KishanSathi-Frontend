"use client";

import {
  CalendarClock,
  FlaskConical,
  Gauge,
  Info,
  Leaf,
  Shovel,
  Sprout,
  Wheat,
} from "lucide-react";
import { useState } from "react";

import { Card } from "@/components/ui/card";
import type {
  Amendment,
  FertilizerPlan,
  ParameterRating,
  SoilAnalysis,
  SuitableCrop,
} from "@/lib/soil-client";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

import type { SoilStrings } from "./soil-strings";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export function rupees(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

function num(n: number, digits = 1): string {
  return Number(n.toFixed(digits)).toLocaleString("en-IN");
}

export function scoreColor(score: number): string {
  if (score >= 85) return "#059669"; // emerald-600
  if (score >= 70) return "#16a34a"; // green-600
  if (score >= 55) return "#d97706"; // amber-600
  if (score >= 40) return "#ea580c"; // orange-600
  return "#e11d48"; // rose-600
}

const STATUS_TONE: Record<string, { bar: string; chip: string }> = {
  good: { bar: "bg-emerald-500", chip: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  warning: { bar: "bg-amber-500", chip: "border-amber-200 bg-amber-50 text-amber-800" },
  poor: { bar: "bg-rose-500", chip: "border-rose-200 bg-rose-50 text-rose-700" },
};

/* ------------------------------------------------------------------ */
/* Score gauge                                                         */
/* ------------------------------------------------------------------ */

export function ScoreGauge({
  score,
  grade,
  label,
  size = 168,
}: {
  score: number;
  grade: string;
  label: string;
  size?: number;
}) {
  const stroke = 14;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, score)) / 100;
  const color = scoreColor(score);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          className="transition-[stroke-dasharray] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-4xl font-bold text-slate-900">{score}</span>
        <span className="text-xs text-slate-500">/ 100</span>
        <span
          className="mt-1 rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
          style={{ backgroundColor: color }}
        >
          {grade} · {label}
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Parameter bar                                                       */
/* ------------------------------------------------------------------ */

function ParameterBar({ p, lang }: { p: ParameterRating; lang: Lang }) {
  const [open, setOpen] = useState(false);
  const tone = STATUS_TONE[p.status] ?? STATUS_TONE.good;
  const max = p.scaleMax || 1;
  const pos = (v: number) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`;
  const valuePct = Math.max(2, Math.min(100, (p.value / max) * 100));

  return (
    <li className="rounded-2xl border border-slate-200 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-semibold text-slate-900">
            {lang === "hi" ? p.labelHi : p.label}
          </span>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="text-slate-400 hover:text-emerald-600"
            aria-label="info"
          >
            <Info className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-slate-900">
            {num(p.value, 2)} <span className="text-xs font-normal text-slate-500">{p.unit}</span>
          </span>
          <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-semibold", tone.chip)}>
            {lang === "hi" ? p.ratingLabelHi : p.ratingLabel}
          </span>
        </div>
      </div>

      {/* Bar with low / medium / high zones */}
      <div className="relative mt-2.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
        {p.lowMax != null && p.highMin != null ? (
          <>
            <div
              className="absolute inset-y-0 bg-emerald-100"
              style={{ left: pos(p.lowMax), width: `calc(${pos(p.highMin)} - ${pos(p.lowMax)})` }}
            />
          </>
        ) : null}
        <div className={cn("absolute inset-y-0 left-0 rounded-full", tone.bar)} style={{ width: `${valuePct}%` }} />
      </div>
      {p.lowMax != null && p.highMin != null ? (
        <div className="relative mt-1 h-3 text-[10px] text-slate-400">
          <span className="absolute -translate-x-1/2" style={{ left: pos(p.lowMax) }}>
            {p.lowMax}
          </span>
          <span className="absolute -translate-x-1/2" style={{ left: pos(p.highMin) }}>
            {p.highMin}
          </span>
        </div>
      ) : null}

      {open ? (
        <p className="mt-2 rounded-xl bg-sky-50 px-3 py-2 text-xs text-sky-800">
          {lang === "hi" ? p.explainHi : p.explain}
        </p>
      ) : null}
      <p className="mt-2 text-xs text-slate-600">{lang === "hi" ? p.adviceHi : p.advice}</p>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Fertilizer plan                                                     */
/* ------------------------------------------------------------------ */

function DoseRow({ label, dose, unit }: { label: string; dose: { n: number; p: number; k: number }; unit?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm">
      <span className="text-slate-600">{label}</span>
      <span className="font-semibold text-slate-900">
        N {num(dose.n)} · P₂O₅ {num(dose.p)} · K₂O {num(dose.k)}
        {unit ? <span className="ml-1 text-xs font-normal text-slate-500">{unit}</span> : null}
      </span>
    </div>
  );
}

function FertilizerPlanView({ plan, t, lang }: { plan: FertilizerPlan; t: SoilStrings; lang: Lang }) {
  const [optionKey, setOptionKey] = useState(plan.options[0]?.key ?? "dap");
  const option = plan.options.find((o) => o.key === optionKey) ?? plan.options[0];
  const ratingWord = (r: string) => (r === "low" ? t.low : r === "high" ? t.high : t.medium);

  return (
    <div className="space-y-4">
      <div className="grid gap-2">
        <DoseRow label={t.recommended} dose={plan.recommendedPerHa} />
        <DoseRow label={t.adjusted} dose={plan.adjustedPerHa} />
        <DoseRow label={t.totalNeed} dose={plan.totalForArea} />
        <p className="text-xs text-slate-500">
          N: {ratingWord(plan.adjustments.n)} {t.soilWas} · P: {ratingWord(plan.adjustments.p)} {t.soilWas} · K:{" "}
          {ratingWord(plan.adjustments.k)} {t.soilWas} — {lang === "hi" ? "कम पर +25%, अधिक पर −25%" : "low +25%, high −25%"}
        </p>
      </div>

      {/* Option switch */}
      <div className="flex flex-wrap gap-2">
        {plan.options.map((o) => (
          <button
            key={o.key}
            type="button"
            onClick={() => setOptionKey(o.key)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
              o.key === option.key
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300",
            )}
          >
            {lang === "hi" ? o.titleHi : o.title}
          </button>
        ))}
      </div>

      {/* Product table — cards on mobile, table on sm+ */}
      <div className="overflow-hidden rounded-2xl border border-slate-200">
        <div className="hidden grid-cols-[1.6fr_0.8fr_0.8fr_0.6fr_0.9fr] gap-2 bg-slate-50 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 sm:grid">
          <span>{t.thProduct}</span>
          <span className="text-right">{t.thPerAcre}</span>
          <span className="text-right">{t.thTotal}</span>
          <span className="text-right">{t.thBags}</span>
          <span className="text-right">{t.thCost}</span>
        </div>
        <ul className="divide-y divide-slate-100">
          {option.products.map((line) => (
            <li
              key={line.product}
              className="grid grid-cols-2 gap-x-2 gap-y-1 px-4 py-3 text-sm sm:grid-cols-[1.6fr_0.8fr_0.8fr_0.6fr_0.9fr] sm:items-center"
            >
              <div className="col-span-2 sm:col-span-1">
                <p className="font-semibold text-slate-900">{lang === "hi" ? line.productNameHi : line.productName}</p>
                <p className="text-xs text-slate-500">
                  {line.grade} · {line.bagKg} kg · {rupees(line.pricePerBag)}
                </p>
              </div>
              <span className="text-slate-600 sm:text-right">
                <span className="text-xs text-slate-400 sm:hidden">{t.thPerAcre}: </span>
                {num(line.kgPerAcre)}
              </span>
              <span className="text-right text-slate-600">
                <span className="text-xs text-slate-400 sm:hidden">{t.thTotal}: </span>
                {num(line.totalKg)}
              </span>
              <span className="font-semibold text-slate-900 sm:text-right">
                <span className="text-xs font-normal text-slate-400 sm:hidden">{t.thBags}: </span>
                {line.bags}
              </span>
              <span className="text-right font-semibold text-emerald-700">{rupees(line.cost)}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50 px-4 py-3">
          <span className="text-sm font-semibold text-emerald-900">
            {t.totalCost}{" "}
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
              {t.indicative}
            </span>
          </span>
          <span className="text-right">
            <span className="text-lg font-bold text-emerald-800">{rupees(option.totalCost)}</span>
            <span className="ml-2 text-xs text-emerald-700">
              ({rupees(option.costPerAcre)} {t.perAcre})
            </span>
          </span>
        </div>
      </div>
      <p className="text-xs text-slate-500">{lang === "hi" ? option.noteHi : option.note}</p>

      {/* Schedule timeline */}
      <div>
        <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <CalendarClock className="h-4 w-4 text-emerald-600" />
          {t.schedule}
        </h4>
        <ol className="relative mt-3 space-y-4 border-l-2 border-emerald-200 pl-5">
          {plan.schedule.map((step) => (
            <li key={step.stage} className="relative">
              <span className="absolute -left-[29px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-emerald-600" />
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  {lang === "hi" ? step.stageHi : step.stage}
                </span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                  {t.day} {step.daysAfterSowing}
                </span>
              </div>
              <p className="text-xs text-slate-500">{lang === "hi" ? step.timingHi : step.timing}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {step.products.map((pr) => (
                  <span
                    key={pr.product}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
                  >
                    {lang === "hi" ? pr.productNameHi : pr.productName}:{" "}
                    <b className="text-slate-900">{num(pr.kg)} kg</b>
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {plan.cropNote ? (
        <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
          {lang === "hi" ? plan.cropNoteHi : plan.cropNote}
        </p>
      ) : null}
      <p className="text-[11px] text-slate-400">{lang === "hi" ? plan.priceNoteHi : plan.priceNote}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Amendments + crops                                                  */
/* ------------------------------------------------------------------ */

const PRIORITY_TONE: Record<string, string> = {
  high: "border-rose-200 bg-rose-50 text-rose-700",
  medium: "border-amber-200 bg-amber-50 text-amber-800",
  low: "border-slate-200 bg-slate-50 text-slate-600",
};

function AmendmentList({ items, t, lang }: { items: Amendment[]; t: SoilStrings; lang: Lang }) {
  if (items.length === 0) return <p className="text-sm text-slate-500">{t.noAmendments}</p>;
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {items.map((a) => (
        <li key={a.key} className="rounded-2xl border border-slate-200 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">{lang === "hi" ? a.titleHi : a.title}</span>
            <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-semibold", PRIORITY_TONE[a.priority])}>
              {t.priority[a.priority]}
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{lang === "hi" ? a.detailHi : a.detail}</p>
          <p className="mt-2 inline-block rounded-lg bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800">
            {lang === "hi" ? a.quantityHi : a.quantity}
          </p>
        </li>
      ))}
    </ul>
  );
}

function CropChips({ crops, t, lang }: { crops: SuitableCrop[]; t: SoilStrings; lang: Lang }) {
  if (crops.length === 0) return <p className="text-sm text-slate-500">{t.noSuitable}</p>;
  return (
    <ul className="flex flex-wrap gap-2">
      {crops.map((c) => (
        <li
          key={c.key}
          title={lang === "hi" ? c.reasonHi : c.reason}
          className={cn(
            "rounded-2xl border px-3 py-2",
            c.fit === "excellent" ? "border-emerald-300 bg-emerald-50" : "border-slate-200 bg-white",
          )}
        >
          <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <Sprout className="h-3.5 w-3.5 text-emerald-600" />
            {lang === "hi" ? c.nameHi : c.name}
            <span className="text-[10px] font-medium text-slate-500">· {t.season[c.season] ?? c.season}</span>
          </p>
          <p className="text-[11px] text-slate-500">
            {t.fit[c.fit]} — {lang === "hi" ? c.reasonHi : c.reason}
          </p>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Full report                                                         */
/* ------------------------------------------------------------------ */

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <Card className="p-4 sm:p-6">
      <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
        <span className="text-emerald-600">{icon}</span>
        {title}
      </h3>
      <div className="mt-4">{children}</div>
    </Card>
  );
}

export function SoilResult({
  analysis,
  t,
  lang,
  areaAcres,
}: {
  analysis: SoilAnalysis;
  t: SoilStrings;
  lang: Lang;
  areaAcres: number;
}) {
  const groups: { key: string; title: string; items: ParameterRating[] }[] = [
    { key: "primary", title: t.groupPrimary, items: analysis.parameters.filter((p) => p.group === "primary") },
    {
      key: "micro",
      title: t.groupMicro.replace(/ \(.*\)$/, ""),
      items: analysis.parameters.filter((p) => p.group !== "primary"),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
          <ScoreGauge
            score={analysis.score}
            grade={analysis.grade}
            label={lang === "hi" ? analysis.gradeLabelHi : analysis.gradeLabel}
          />
          <div className="flex-1 text-center sm:text-left">
            <p className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-700 sm:justify-start">
              <Gauge className="h-4 w-4" />
              {t.score}
            </p>
            <p className="mt-2 text-base font-semibold text-slate-900 sm:text-lg">
              {lang === "hi" ? analysis.summaryHi : analysis.summary}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              {(["good", "warning", "poor"] as const).map((s) => {
                const count = analysis.parameters.filter((p) => p.status === s).length;
                if (!count) return null;
                const lbl =
                  s === "good"
                    ? lang === "hi" ? "ठीक" : "Good"
                    : s === "warning"
                      ? lang === "hi" ? "ध्यान दें" : "Watch"
                      : lang === "hi" ? "कमी" : "Deficient";
                return (
                  <span key={s} className={cn("rounded-full border px-2.5 py-1 text-xs font-semibold", STATUS_TONE[s].chip)}>
                    {count} {lbl}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      <Section icon={<FlaskConical className="h-5 w-5" />} title={t.parameters}>
        <div className="space-y-5">
          {groups
            .filter((g) => g.items.length)
            .map((g) => (
              <div key={g.key}>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{g.title}</p>
                <ul className="grid gap-3 md:grid-cols-2">
                  {g.items.map((p) => (
                    <ParameterBar key={p.key} p={p} lang={lang} />
                  ))}
                </ul>
              </div>
            ))}
        </div>
      </Section>

      <Section
        icon={<Wheat className="h-5 w-5" />}
        title={
          analysis.fertilizerPlan
            ? `${t.plan} — ${lang === "hi" ? analysis.fertilizerPlan.cropNameHi : analysis.fertilizerPlan.cropName}, ${areaAcres} ${t.acres}`
            : t.plan
        }
      >
        {analysis.fertilizerPlan ? (
          <FertilizerPlanView key={analysis.fertilizerPlan.crop} plan={analysis.fertilizerPlan} t={t} lang={lang} />
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">{t.noCrop}</p>
        )}
      </Section>

      <Section icon={<Shovel className="h-5 w-5" />} title={t.amendments}>
        <AmendmentList items={analysis.amendments} t={t} lang={lang} />
      </Section>

      <Section icon={<Leaf className="h-5 w-5" />} title={t.suitable}>
        <CropChips crops={analysis.suitableCrops} t={t} lang={lang} />
      </Section>

      <p className="px-1 text-xs text-slate-500">{lang === "hi" ? analysis.disclaimerHi : analysis.disclaimer}</p>
    </div>
  );
}
