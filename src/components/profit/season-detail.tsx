"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  Loader2,
  Pencil,
  ReceiptText,
  Trash2,
} from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { apiGetSeasonPnl, type SeasonPnL } from "@/lib/seasons-client";
import { getToken } from "@/lib/use-auth";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import {
  catColor,
  catLabel,
  inr,
  pct,
  seasonLabel,
  shortDate,
  statusLabel,
  statusTone,
} from "./profit-shared";

const strings = {
  en: {
    back: "All seasons",
    loading: "Calculating profit & loss...",
    retry: "Try again",
    edit: "Edit",
    del: "Delete",
    confirmDel: "Delete this season? Your expenses stay in the expense tracker.",
    report: "PDF report",
    addCosts: "Add costs in Expense Tracker",
    pnl: "Profit & loss",
    revenue: "Revenue",
    cost: "Total cost",
    profit: "Profit",
    perAcre: "per acre",
    roi: "Return on cost",
    margin: "Margin",
    costPerAcre: "Cost per acre",
    costPerQtl: "Cost per quintal",
    breakEvenPrice: "Break-even price",
    breakEvenYield: "Break-even yield",
    yield: "Yield",
    price: "Price used",
    qtl: "qtl",
    qtlAcre: "qtl/acre",
    perQtl: "/qtl",
    basis: {
      actual: "Actual sale",
      partial: "Part sold + rest at market price",
      projected: "Projected",
      none: "No yield entered yet",
    },
    yieldBasis: { actual: "actual", expected: "expected", none: "not entered" },
    priceBasis: {
      sale: "your sale price",
      market_live: "today's live mandi price",
      market_reference: "reference mandi price",
      none: "—",
    },
    costBreakdown: "Where the money went",
    window: "Costs counted from {a} to {b} for expenses tagged “{c}”.",
    noCosts: "No expenses tagged with this crop in the season window yet.",
    expenses: "Linked expenses",
    sown: "Sown",
    harvest: "Harvest",
    area: "Area",
    acres: "acres",
    expenseCount: "{n} linked expenses",
  },
  hi: {
    back: "सभी सीज़न",
    loading: "लाभ-हानि का हिसाब हो रहा है...",
    retry: "फिर से कोशिश करें",
    edit: "बदलें",
    del: "हटाएँ",
    confirmDel: "यह सीज़न हटाएँ? आपके खर्च खर्च-ट्रैकर में बने रहेंगे।",
    report: "PDF रिपोर्ट",
    addCosts: "खर्च-ट्रैकर में खर्च जोड़ें",
    pnl: "लाभ और हानि",
    revenue: "आमदनी",
    cost: "कुल खर्च",
    profit: "लाभ",
    perAcre: "प्रति एकड़",
    roi: "खर्च पर लाभ",
    margin: "मार्जिन",
    costPerAcre: "प्रति एकड़ लागत",
    costPerQtl: "प्रति क्विंटल लागत",
    breakEvenPrice: "बराबरी भाव",
    breakEvenYield: "बराबरी उपज",
    yield: "उपज",
    price: "लिया गया भाव",
    qtl: "क्विंटल",
    qtlAcre: "क्विंटल/एकड़",
    perQtl: "/क्विंटल",
    basis: {
      actual: "वास्तविक बिक्री",
      partial: "कुछ बिका + बाकी बाज़ार भाव पर",
      projected: "अनुमानित",
      none: "अभी उपज दर्ज नहीं",
    },
    yieldBasis: { actual: "वास्तविक", expected: "अनुमानित", none: "दर्ज नहीं" },
    priceBasis: {
      sale: "आपका बिक्री भाव",
      market_live: "आज का लाइव मंडी भाव",
      market_reference: "संदर्भ मंडी भाव",
      none: "—",
    },
    costBreakdown: "पैसा कहाँ गया",
    window: "“{c}” टैग वाले खर्च {a} से {b} तक गिने गए।",
    noCosts: "सीज़न की अवधि में इस फसल के टैग वाला कोई खर्च अभी नहीं है।",
    expenses: "जुड़े हुए खर्च",
    sown: "बुवाई",
    harvest: "कटाई",
    area: "क्षेत्रफल",
    acres: "एकड़",
    expenseCount: "{n} जुड़े हुए खर्च",
  },
} as const;

interface SeasonDetailProps {
  lang: Lang;
  seasonId: string;
  refreshKey: number;
  onBack: () => void;
  onEdit: (pnl: SeasonPnL) => void;
  onDelete: (id: string) => Promise<void>;
}

/** P&L card for one season: KPIs, cost pie, break-even and linked expenses. */
export function SeasonDetail({ lang, seasonId, refreshKey, onBack, onEdit, onDelete }: SeasonDetailProps) {
  const t = strings[lang];
  const [pnl, setPnl] = useState<SeasonPnL | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      setPnl(await apiGetSeasonPnl(token, seasonId));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [seasonId]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  async function handleDelete() {
    if (!window.confirm(t.confirmDel)) return;
    setDeleting(true);
    try {
      await onDelete(seasonId);
    } finally {
      setDeleting(false);
    }
  }

  const header = (
    <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800">
      <ArrowLeft className="h-4 w-4" />
      {t.back}
    </button>
  );

  if (loading && !pnl) {
    return (
      <div className="space-y-3">
        {header}
        <Card className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
          {t.loading}
        </Card>
      </div>
    );
  }
  if (error || !pnl) {
    return (
      <div className="space-y-3">
        {header}
        <Card className="space-y-3 p-8 text-center">
          <p className="text-sm text-rose-600">{error}</p>
          <Button variant="secondary" onClick={() => void load()}>{t.retry}</Button>
        </Card>
      </div>
    );
  }

  const s = pnl.season;
  const tone = statusTone[s.status];
  const pieData = pnl.costByCategory.map((c) => ({ name: catLabel(c.category, lang), value: c.total, color: catColor(c.category) }));

  return (
    <div className="space-y-4">
      {header}
      <Card className="p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">{s.crop}</h2>
              <span className="text-sm text-slate-500">
                {seasonLabel[s.season][lang]} {s.year}
              </span>
              <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold", tone.chip)}>
                <span className={cn("h-1.5 w-1.5 rounded-full", tone.dot)} />
                {statusLabel[s.status][lang]}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {t.area}: {s.areaAcres} {t.acres} · {t.sown}: {shortDate(s.sowingDate, lang)} · {t.harvest}:{" "}
              {shortDate(s.actualHarvestDate ?? s.expectedHarvestDate, lang)}
            </p>
            {s.notes ? <p className="mt-1 text-sm italic text-slate-500">{s.notes}</p> : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => onEdit(pnl)} className="px-3 py-2">
              <Pencil className="h-4 w-4" />
              {t.edit}
            </Button>
            <Link href={`/reports?season=${s.id}`} className={buttonStyles("secondary", "px-3 py-2")}>
              <FileText className="h-4 w-4" />
              {t.report}
            </Link>
            <Button variant="ghost" onClick={() => void handleDelete()} disabled={deleting} className="px-3 py-2 text-rose-600 hover:bg-rose-50">
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              {t.del}
            </Button>
          </div>
        </div>

        {/* P&L headline */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t.revenue}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{inr(pnl.revenue)}</p>
            <p className="text-xs text-slate-500">{t.basis[pnl.revenueBasis]}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t.cost}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{inr(pnl.totalCost)}</p>
            <p className="text-xs text-slate-500">{t.expenseCount.replace("{n}", String(pnl.expenseCount))}</p>
          </div>
          <div className={cn("rounded-2xl border p-4", pnl.profit >= 0 ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50")}>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t.profit}</p>
            <p className={cn("mt-1 text-2xl font-bold", pnl.profit >= 0 ? "text-emerald-700" : "text-rose-700")}>{inr(pnl.profit)}</p>
            <p className="text-xs text-slate-600">{inr(pnl.profitPerAcre)} {t.perAcre}</p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Metric label={t.roi} value={pct(pnl.roiPct)} />
          <Metric label={t.margin} value={pct(pnl.marginPct)} />
          <Metric label={t.costPerAcre} value={inr(pnl.costPerAcre)} />
          <Metric label={t.costPerQtl} value={pnl.costPerQtl !== null ? inr(pnl.costPerQtl) : "—"} />
          <Metric label={t.breakEvenPrice} value={pnl.breakEvenPrice !== null ? `${inr(pnl.breakEvenPrice)}${t.perQtl}` : "—"} />
          <Metric label={t.breakEvenYield} value={pnl.breakEvenYieldPerAcre !== null ? `${pnl.breakEvenYieldPerAcre} ${t.qtlAcre}` : "—"} />
          <Metric label={t.yield} value={`${pnl.yieldQtl} ${t.qtl}`} sub={`${pnl.yieldPerAcre} ${t.qtlAcre} · ${t.yieldBasis[pnl.yieldBasis]}`} />
          <Metric label={t.price} value={pnl.pricePerQtl ? `${inr(pnl.pricePerQtl)}${t.perQtl}` : "—"} sub={t.priceBasis[pnl.priceBasis]} />
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-900">{t.costBreakdown}</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {t.window
              .replace("{a}", shortDate(pnl.costWindowStart, lang))
              .replace("{b}", shortDate(pnl.costWindowEnd, lang))
              .replace("{c}", s.crop)}
          </p>
          {pieData.length === 0 ? (
            <div className="mt-4 space-y-3 rounded-2xl border border-dashed border-slate-200 p-5 text-center">
              <p className="text-sm text-slate-500">{t.noCosts}</p>
              <Link href="/expense-tracker" className={buttonStyles("secondary", "px-4 py-2")}>
                <ReceiptText className="h-4 w-4" />
                {t.addCosts}
              </Link>
            </div>
          ) : (
            <div className="mt-2 grid items-center gap-3 sm:grid-cols-[180px_1fr]">
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={2}>
                      {pieData.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => inr(Number(v))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-1.5">
                {pnl.costByCategory.map((c) => (
                  <li key={c.category} className="flex items-center gap-2 text-sm">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: catColor(c.category) }} />
                    <span className="flex-1 text-slate-700">{catLabel(c.category, lang)}</span>
                    <span className="font-semibold text-slate-900">{inr(c.total)}</span>
                    <span className="w-12 text-right text-xs text-slate-500">{c.sharePct}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">{t.expenses}</h3>
            <Link href="/expense-tracker" className="text-xs font-semibold text-emerald-700 hover:text-emerald-800">
              {t.addCosts} →
            </Link>
          </div>
          {pnl.expenses.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">{t.noCosts}</p>
          ) : (
            <ul className="mt-3 max-h-64 divide-y divide-slate-100 overflow-auto">
              {[...pnl.expenses].reverse().map((e) => (
                <li key={e.id} className="flex items-center gap-3 py-2 text-sm">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: catColor(e.category) }} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-800">{catLabel(e.category, lang)}</p>
                    <p className="truncate text-xs text-slate-500">
                      {shortDate(e.spentOn, lang)}
                      {e.note ? ` · ${e.note}` : ""}
                    </p>
                  </div>
                  <span className="font-semibold text-slate-900">{inr(e.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function Metric({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-bold text-slate-900">{value}</p>
      {sub ? <p className="text-[11px] text-slate-500">{sub}</p> : null}
    </div>
  );
}
