"use client";

import { useMemo } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { ScheduleRow } from "@/lib/loan-client";
import type { Lang } from "@/lib/use-language";

import { MONTH_SHORT, rupees, rupeesShort, type LoanStrings } from "./loan-strings";

interface Point {
  label: string;
  principal: number;
  interest: number;
  balance: number;
}

/**
 * Bucket the schedule for charting. Up to 36 months are shown month by month;
 * longer loans are grouped by year so the bars stay readable on a phone.
 * Bars show what is *paid* in the bucket (principal + interest settled);
 * the line shows the balance still owed at the end of the bucket.
 */
function buildPoints(rows: ScheduleRow[], lang: Lang): { points: Point[]; yearly: boolean } {
  const yearly = rows.length > 36;
  if (!yearly) {
    const points = rows.map((r) => {
      const d = new Date(`${r.date}T00:00:00`);
      return {
        label: `${MONTH_SHORT[lang][d.getMonth()]} ${String(d.getFullYear()).slice(2)}`,
        principal: Math.round(r.principal),
        // Interest settled with this payment (accrued interest for KCC/seasonal).
        interest: Math.round(r.isPayment ? r.payment - r.principal : 0),
        balance: Math.round(r.closingBalance),
      };
    });
    return { points, yearly };
  }
  const map = new Map<string, Point>();
  for (const r of rows) {
    const y = r.date.slice(0, 4);
    const p = map.get(y) ?? { label: y, principal: 0, interest: 0, balance: 0 };
    p.principal += r.principal;
    p.interest += r.isPayment ? r.payment - r.principal : 0;
    p.balance = r.closingBalance;
    map.set(y, p);
  }
  return {
    points: Array.from(map.values()).map((p) => ({
      ...p,
      principal: Math.round(p.principal),
      interest: Math.round(p.interest),
      balance: Math.round(p.balance),
    })),
    yearly,
  };
}

export function LoanChart({
  rows,
  lang,
  t,
}: {
  rows: ScheduleRow[];
  lang: Lang;
  t: LoanStrings;
}) {
  const { points, yearly } = useMemo(() => buildPoints(rows, lang), [rows, lang]);

  return (
    <div>
      <p className="mb-3 text-xs text-slate-500">
        {yearly ? t.chartHintYear : t.chartHintMonth}
      </p>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={points} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: "#64748b" }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              minTickGap={12}
            />
            <YAxis
              yAxisId="pay"
              tick={{ fontSize: 11, fill: "#64748b" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => rupeesShort(Number(v))}
              width={56}
            />
            <YAxis
              yAxisId="bal"
              orientation="right"
              tick={{ fontSize: 11, fill: "#94a3b8" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => rupeesShort(Number(v))}
              width={52}
            />
            <Tooltip
              cursor={{ fill: "rgba(16,185,129,0.06)" }}
              contentStyle={{ borderRadius: 16, border: "1px solid #e2e8f0", fontSize: 12 }}
              formatter={(value, name) => [rupees(Number(value)), String(name)]}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />
            <Bar
              yAxisId="pay"
              dataKey="principal"
              name={t.principalPart}
              stackId="a"
              fill="#16a34a"
            />
            <Bar
              yAxisId="pay"
              dataKey="interest"
              name={t.interestPart}
              stackId="a"
              fill="#f59e0b"
              radius={[6, 6, 0, 0]}
            />
            <Line
              yAxisId="bal"
              type="monotone"
              dataKey="balance"
              name={t.balance}
              stroke="#0f172a"
              strokeWidth={2}
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
