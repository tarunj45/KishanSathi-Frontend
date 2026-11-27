"use client";

import { useMemo, useState } from "react";

import type { ScheduleRow } from "@/lib/loan-client";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

import { formatDate, rupees, type LoanStrings } from "./loan-strings";

const PAGE = 24;

/**
 * Repayment schedule. By default only months with a payment are listed
 * (KCC / seasonal loans have many interest-only months); the farmer can
 * toggle to see every month. Desktop gets a table, phones get compact cards.
 */
export function ScheduleTable({
  rows,
  lang,
  t,
}: {
  rows: ScheduleRow[];
  lang: Lang;
  t: LoanStrings;
}) {
  const hasGaps = rows.some((r) => !r.isPayment);
  const [showAll, setShowAll] = useState(false);
  const [limit, setLimit] = useState(PAGE);

  const visible = useMemo(
    () => (showAll || !hasGaps ? rows : rows.filter((r) => r.isPayment)),
    [rows, showAll, hasGaps],
  );
  const shown = visible.slice(0, limit);

  return (
    <div>
      {hasGaps ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-500">{t.scheduleHint}</p>
          <button
            type="button"
            onClick={() => {
              setShowAll((v) => !v);
              setLimit(PAGE);
            }}
            className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
          >
            {showAll ? t.showPayments : t.showAll}
          </button>
        </div>
      ) : null}

      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 md:block">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-3 py-2.5 text-left">{t.thNo}</th>
              <th className="px-3 py-2.5 text-left">{t.thDate}</th>
              <th className="px-3 py-2.5 text-right">{t.thOpening}</th>
              <th className="px-3 py-2.5 text-right">{t.thInterest}</th>
              <th className="px-3 py-2.5 text-right">{t.thPrincipal}</th>
              <th className="px-3 py-2.5 text-right">{t.thPayment}</th>
              <th className="px-3 py-2.5 text-right">{t.thClosing}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shown.map((r) => (
              <tr key={r.period} className={cn(!r.isPayment && "text-slate-400")}>
                <td className="px-3 py-2">{r.period}</td>
                <td className="px-3 py-2 whitespace-nowrap">{formatDate(r.date, lang)}</td>
                <td className="px-3 py-2 text-right">{rupees(r.openingBalance)}</td>
                <td className="px-3 py-2 text-right text-amber-700">{rupees(r.interest)}</td>
                <td className="px-3 py-2 text-right text-emerald-700">{rupees(r.principal)}</td>
                <td className="px-3 py-2 text-right font-semibold text-slate-900">
                  {r.isPayment ? rupees(r.payment) : <span className="text-xs font-normal text-slate-400">{t.noPayment}</span>}
                </td>
                <td className="px-3 py-2 text-right">{rupees(r.closingBalance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="space-y-2 md:hidden">
        {shown.map((r) => (
          <li
            key={r.period}
            className={cn(
              "rounded-xl border px-3 py-2.5 text-sm",
              r.isPayment ? "border-slate-200 bg-white" : "border-slate-100 bg-slate-50 text-slate-400",
            )}
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800">
                #{r.period} · {formatDate(r.date, lang)}
              </span>
              <span className="font-bold text-slate-900">
                {r.isPayment ? rupees(r.payment) : t.noPayment}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-500">
              <span>
                {t.thInterest}: <span className="text-amber-700">{rupees(r.interest)}</span>
              </span>
              <span>
                {t.thPrincipal}: <span className="text-emerald-700">{rupees(r.principal)}</span>
              </span>
              <span>
                {t.thClosing}: {rupees(r.closingBalance)}
              </span>
            </div>
          </li>
        ))}
      </ul>

      {visible.length > limit ? (
        <div className="mt-3 text-center">
          <button
            type="button"
            onClick={() => setLimit((l) => l + PAGE)}
            className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
          >
            {t.showMore} ({visible.length - limit})
          </button>
        </div>
      ) : null}
    </div>
  );
}
