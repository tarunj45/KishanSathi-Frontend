"use client";

import { Award, CalendarRange, CreditCard, Repeat } from "lucide-react";

import type { ComparisonItem, LoanType } from "@/lib/loan-client";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

import { TYPE_COLORS, rupees, type LoanStrings } from "./loan-strings";

const TYPE_ICON = {
  emi: Repeat,
  kcc: CreditCard,
  seasonal: CalendarRange,
} as const;

export function LoanComparison({
  items,
  cheapest,
  current,
  lang,
  t,
  onPick,
}: {
  items: ComparisonItem[];
  cheapest: LoanType | null;
  current: LoanType;
  lang: Lang;
  t: LoanStrings;
  onPick: (type: LoanType) => void;
}) {
  const maxInterest = Math.max(1, ...items.filter((i) => i.available).map((i) => i.totalInterest));

  return (
    <div className="grid gap-3 md:grid-cols-3">
      {items.map((c) => {
        const Icon = TYPE_ICON[c.loanType];
        const isCheapest = c.available && c.loanType === cheapest;
        const isCurrent = c.loanType === current;
        return (
          <div
            key={c.loanType}
            className={cn(
              "relative flex flex-col rounded-2xl border p-4 transition",
              isCheapest
                ? "border-emerald-400 bg-emerald-50/60 ring-2 ring-emerald-100"
                : "border-slate-200 bg-white",
              !c.available && "opacity-60",
            )}
          >
            {isCheapest ? (
              <span className="absolute -top-2.5 right-3 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
                <Award className="h-3 w-3" />
                {t.cheapest}
              </span>
            ) : null}
            <div className="flex items-center gap-2">
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: TYPE_COLORS[c.loanType] }}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="text-sm font-bold text-slate-900">{t.typeLabels[c.loanType]}</span>
            </div>

            {c.available ? (
              <>
                <p className="mt-3 text-xs text-slate-500">{t.totalInterest}</p>
                <p className="text-xl font-bold text-slate-900">{rupees(c.totalInterest)}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(c.totalInterest / maxInterest) * 100}%`,
                      backgroundColor: TYPE_COLORS[c.loanType],
                    }}
                  />
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-slate-500">{t.totalPaid}</dt>
                    <dd className="font-semibold text-slate-800">{rupees(c.totalPaid)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">{t.effectiveRate}</dt>
                    <dd className="font-semibold text-slate-800">{c.effectiveAnnualRate}%</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">{t.largestPayment}</dt>
                    <dd className="font-semibold text-slate-800">{rupees(c.largestPayment)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">{t.payments}</dt>
                    <dd className="font-semibold text-slate-800">{c.paymentsCount}</dd>
                  </div>
                </dl>
              </>
            ) : (
              <p className="mt-3 text-sm font-semibold text-slate-500">{t.notAvailable}</p>
            )}
            <p className="mt-3 text-xs text-slate-500">{lang === "hi" ? c.noteHi : c.noteEn}</p>

            <div className="mt-auto pt-3">
              {isCurrent ? (
                <span className="inline-flex w-full items-center justify-center rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white">
                  {t.current}
                </span>
              ) : (
                <button
                  type="button"
                  disabled={!c.available}
                  onClick={() => onPick(c.loanType)}
                  className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 disabled:pointer-events-none"
                >
                  {t.useThis}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
