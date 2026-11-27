"use client";

import { useState } from "react";
import {
  BellRing,
  CalendarClock,
  Landmark,
  Loader2,
  Pencil,
  PiggyBank,
  Trash2,
  Wallet,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import type { LoanPlan, LoanSummary } from "@/lib/loan-client";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

import { TYPE_COLORS, formatDate, rupees, type LoanStrings } from "./loan-strings";

export function SavedLoans({
  plans,
  summary,
  lang,
  t,
  editingId,
  onEdit,
  onDelete,
}: {
  plans: LoanPlan[];
  summary: LoanSummary | null;
  lang: Lang;
  t: LoanStrings;
  editingId: string | null;
  onEdit: (plan: LoanPlan) => void;
  onDelete: (id: string) => Promise<void>;
}) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const remove = async (id: string) => {
    if (!window.confirm(t.deleteConfirm)) return;
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Card className="p-5 sm:p-7">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <Landmark className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-lg font-bold text-slate-900">{t.myLoans}</h2>
          <p className="text-sm text-slate-500">{t.myLoansHint}</p>
        </div>
      </div>

      {summary && summary.plansCount > 0 ? (
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat
            icon={<Wallet className="h-4 w-4" />}
            label={t.outstanding}
            value={rupees(summary.totalOutstanding)}
            sub={`${summary.activeCount} ${t.activeLoans}`}
            tone="emerald"
          />
          <Stat
            icon={<CalendarClock className="h-4 w-4" />}
            label={t.nextDue}
            value={summary.nextDueDate ? rupees(summary.nextDueAmount) : "—"}
            sub={summary.nextDueDate ? formatDate(summary.nextDueDate, lang) : undefined}
            tone="amber"
          />
          <Stat
            icon={<PiggyBank className="h-4 w-4" />}
            label={t.interestBurden}
            value={rupees(summary.totalInterest)}
            sub={`${rupees(summary.remainingInterest)} ${t.interestLeft}`}
            tone="rose"
          />
          <Stat
            icon={<Landmark className="h-4 w-4" />}
            label={t.totalBorrowed}
            value={rupees(summary.totalPrincipal)}
            tone="slate"
          />
        </div>
      ) : null}

      {summary && summary.upcoming.length ? (
        <div className="mt-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            {t.upcoming}
          </p>
          <ul className="flex flex-wrap gap-2">
            {summary.upcoming.slice(0, 6).map((u) => (
              <li
                key={`${u.planId}-${u.date}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900"
              >
                <BellRing className="h-3.5 w-3.5" />
                {formatDate(u.date, lang)} · {rupees(u.amount)} · {u.planName}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {plans.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center text-sm text-slate-500">
          {t.noLoans}
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 lg:grid-cols-2">
          {plans.map((p) => {
            const repaidPct = p.principal
              ? Math.min(100, ((p.principal - p.outstanding) / p.principal) * 100)
              : 0;
            return (
              <li
                key={p.id}
                className={cn(
                  "rounded-2xl border bg-white p-4",
                  editingId === p.id ? "border-emerald-400 ring-2 ring-emerald-100" : "border-slate-200",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-slate-900">{p.name}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <span
                        className="inline-flex rounded-full px-2 py-0.5 font-semibold text-white"
                        style={{ backgroundColor: TYPE_COLORS[p.loanType] }}
                      >
                        {t.typeLabels[p.loanType]}
                      </span>
                      <span>
                        {t.lenderLabels[p.lenderType]}
                        {p.lenderName ? ` · ${p.lenderName}` : ""}
                      </span>
                      <span>· {p.annualRate}%</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center">
                    <button
                      type="button"
                      onClick={() => onEdit(p)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                      aria-label={t.edit}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void remove(p.id)}
                      disabled={deletingId === p.id}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={t.delete}
                    >
                      {deletingId === p.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${repaidPct}%` }} />
                </div>

                <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <dt className="text-slate-500">{t.outstanding}</dt>
                    <dd className="font-bold text-slate-900">{rupees(p.outstanding)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">{t.nextDue}</dt>
                    <dd className="font-semibold text-slate-800">
                      {p.isClosed ? (
                        <span className="text-emerald-700">{t.closed}</span>
                      ) : p.nextDueDate ? (
                        <>
                          {rupees(p.nextDueAmount)}
                          <span className="block font-normal text-slate-500">
                            {formatDate(p.nextDueDate, lang)}
                          </span>
                        </>
                      ) : (
                        "—"
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">{t.totalInterest}</dt>
                    <dd className="font-semibold text-amber-700">{rupees(p.totalInterest)}</dd>
                  </div>
                </dl>
                <p className="mt-2 text-xs text-slate-500">
                  {t.paidSoFar}: {rupees(p.paidSoFar)} · {t.ends}: {formatDate(p.endDate, lang)}
                </p>
                {p.notes ? <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">{p.notes}</p> : null}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function Stat({
  icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  tone: "emerald" | "amber" | "rose" | "slate";
}) {
  const tones = {
    emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
    amber: "border-amber-200 bg-amber-50 text-amber-700",
    rose: "border-rose-200 bg-rose-50 text-rose-700",
    slate: "border-slate-200 bg-slate-50 text-slate-600",
  } as const;
  return (
    <div className={cn("rounded-2xl border px-4 py-3", tones[tone])}>
      <p className="flex items-center gap-1.5 text-xs font-medium">
        {icon}
        {label}
      </p>
      <p className="mt-1 text-lg font-bold text-slate-900 sm:text-xl">{value}</p>
      {sub ? <p className="text-xs text-slate-500">{sub}</p> : null}
    </div>
  );
}
