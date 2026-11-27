"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Calculator,
  ChevronRight,
  IndianRupee,
  Loader2,
  Plus,
  ReceiptText,
  Sprout,
  TrendingUp,
  Trophy,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  SEASON_STATUSES,
  apiCompareSeasons,
  apiCreateSeason,
  apiDeleteSeason,
  apiGetSeasonSummary,
  apiListSeasons,
  apiUpdateSeason,
  type Season,
  type SeasonCompare,
  type SeasonInput,
  type SeasonStatus,
  type SeasonSummary,
} from "@/lib/seasons-client";
import { getToken } from "@/lib/use-auth";
import { useLanguage } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import { inr, pct, seasonLabel, shortDate, statusLabel, statusTone } from "./profit-shared";
import { QuickCalculator } from "./quick-calculator";
import { SeasonDetail } from "./season-detail";
import { SeasonForm } from "./season-form";

const strings = {
  en: {
    eyebrow: "Profit calculator",
    title: "Season & yield tracker",
    subtitle:
      "Track every crop season from sowing to sale. Costs come from your Expense Tracker, so you see real profit per acre.",
    tabSeasons: "My seasons",
    tabQuick: "Quick calculator",
    loading: "Loading your seasons...",
    retry: "Try again",
    thisYear: "This year ({y})",
    seasons: "Seasons",
    area: "Area",
    acres: "acres",
    cost: "Cost",
    revenue: "Revenue",
    profit: "Profit",
    roi: "ROI",
    best: "Best season",
    perAcre: "/acre",
    unlinked: "{v} of this year's expenses are not linked to any season. Tag them with a crop name so they count in the P&L.",
    openExpenses: "Open Expense Tracker",
    pipeline: "Season pipeline",
    all: "All",
    add: "Add season",
    emptyTitle: "No seasons yet",
    empty: "Add your first crop season to start tracking profit. Example: Wheat, Rabi 2025, 4 acres.",
    emptyFilter: "No seasons with this status.",
    projected: "projected",
    compareTitle: "Profit per acre across seasons",
    compareSub: "Compare crops and seasons on the same footing. Projected seasons use expected yield and today's mandi price.",
    avg: "Average",
    compareEmpty: "Add at least one season to compare.",
  },
  hi: {
    eyebrow: "लाभ कैलकुलेटर",
    title: "सीज़न और उपज ट्रैकर",
    subtitle:
      "हर फसल सीज़न को बुवाई से बिक्री तक ट्रैक करें। खर्च आपके खर्च-ट्रैकर से आते हैं, इसलिए आपको असली प्रति एकड़ लाभ दिखता है।",
    tabSeasons: "मेरे सीज़न",
    tabQuick: "त्वरित कैलकुलेटर",
    loading: "आपके सीज़न लोड हो रहे हैं...",
    retry: "फिर से कोशिश करें",
    thisYear: "इस वर्ष ({y})",
    seasons: "सीज़न",
    area: "क्षेत्रफल",
    acres: "एकड़",
    cost: "खर्च",
    revenue: "आमदनी",
    profit: "लाभ",
    roi: "ROI",
    best: "सबसे अच्छा सीज़न",
    perAcre: "/एकड़",
    unlinked: "इस वर्ष के {v} के खर्च किसी सीज़न से नहीं जुड़े हैं। उनमें फसल का नाम डालें ताकि वे लाभ-हानि में गिने जाएँ।",
    openExpenses: "खर्च-ट्रैकर खोलें",
    pipeline: "सीज़न की स्थिति",
    all: "सभी",
    add: "सीज़न जोड़ें",
    emptyTitle: "अभी कोई सीज़न नहीं",
    empty: "लाभ ट्रैक करने के लिए अपना पहला फसल सीज़न जोड़ें। उदाहरण: गेहूँ, रबी 2025, 4 एकड़।",
    emptyFilter: "इस स्थिति का कोई सीज़न नहीं।",
    projected: "अनुमानित",
    compareTitle: "सीज़न के अनुसार प्रति एकड़ लाभ",
    compareSub: "फसलों और सीज़नों की बराबरी से तुलना करें। अनुमानित सीज़न में अपेक्षित उपज और आज का मंडी भाव लिया गया है।",
    avg: "औसत",
    compareEmpty: "तुलना के लिए कम से कम एक सीज़न जोड़ें।",
  },
} as const;

type View = { kind: "list" } | { kind: "detail"; id: string } | { kind: "form"; season: Season | null; returnTo: string | null };

/** Real profit calculator: seasons with P&L from expenses + a what-if calculator. */
export function ProfitCalculator() {
  const { lang } = useLanguage();
  const t = strings[lang];
  const [tab, setTab] = useState<"seasons" | "quick">("seasons");
  const [view, setView] = useState<View>({ kind: "list" });
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [compare, setCompare] = useState<SeasonCompare | null>(null);
  const [summary, setSummary] = useState<SeasonSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<SeasonStatus | "all">("all");
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [list, cmp, sum] = await Promise.all([
        apiListSeasons(token),
        apiCompareSeasons(token),
        apiGetSeasonSummary(token),
      ]);
      setSeasons(list);
      setCompare(cmp);
      setSummary(sum);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const profitById = useMemo(() => {
    const m = new Map<string, { profit: number; perAcre: number; basis: string }>();
    compare?.items.forEach((i) => m.set(i.id, { profit: i.profit, perAcre: i.profitPerAcre, basis: i.revenueBasis }));
    return m;
  }, [compare]);

  const counts = useMemo(() => {
    const c: Record<SeasonStatus, number> = { planned: 0, growing: 0, harvested: 0, sold: 0 };
    seasons.forEach((s) => (c[s.status] += 1));
    return c;
  }, [seasons]);

  const visible = filter === "all" ? seasons : seasons.filter((s) => s.status === filter);

  async function save(input: SeasonInput, existing: Season | null, returnTo: string | null) {
    const token = getToken();
    if (!token) return;
    const saved = existing ? await apiUpdateSeason(token, existing.id, input) : await apiCreateSeason(token, input);
    await load();
    setRefreshKey((k) => k + 1);
    setView(returnTo ? { kind: "detail", id: returnTo } : existing ? { kind: "list" } : { kind: "detail", id: saved.id });
  }

  async function remove(id: string) {
    const token = getToken();
    if (!token) return;
    await apiDeleteSeason(token, id);
    setView({ kind: "list" });
    await load();
  }

  const chartData = (compare?.items ?? []).map((i) => ({
    name: `${i.crop} ${seasonLabel[i.season as keyof typeof seasonLabel]?.[lang] ?? i.season} ${String(i.year).slice(2)}`,
    perAcre: Math.round(i.profitPerAcre),
    best: i.id === compare?.bestId,
    projected: i.revenueBasis === "projected" || i.revenueBasis === "partial",
  }));

  return (
    <div className="space-y-5">
      <Card className="p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">{t.eyebrow}</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">{t.title}</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">{t.subtitle}</p>
        <div className="mt-4 inline-flex rounded-2xl border border-slate-200 bg-slate-50 p-1">
          {(["seasons", "quick"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition",
                tab === k ? "bg-emerald-600 text-white shadow-sm" : "text-slate-600 hover:bg-white",
              )}
            >
              {k === "seasons" ? <Sprout className="h-4 w-4" /> : <Calculator className="h-4 w-4" />}
              {k === "seasons" ? t.tabSeasons : t.tabQuick}
            </button>
          ))}
        </div>
      </Card>

      {tab === "quick" ? (
        <QuickCalculator lang={lang} />
      ) : view.kind === "form" ? (
        <SeasonForm
          lang={lang}
          season={view.season}
          onCancel={() => setView(view.returnTo ? { kind: "detail", id: view.returnTo } : { kind: "list" })}
          onSubmit={(input) => save(input, view.season, view.returnTo)}
        />
      ) : view.kind === "detail" ? (
        <SeasonDetail
          lang={lang}
          seasonId={view.id}
          refreshKey={refreshKey}
          onBack={() => setView({ kind: "list" })}
          onEdit={(pnl) => setView({ kind: "form", season: pnl.season, returnTo: pnl.season.id })}
          onDelete={remove}
        />
      ) : loading && !summary ? (
        <Card className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
          {t.loading}
        </Card>
      ) : error && !summary ? (
        <Card className="space-y-3 p-8 text-center">
          <p className="text-sm text-rose-600">{error}</p>
          <Button variant="secondary" onClick={() => void load()}>{t.retry}</Button>
        </Card>
      ) : (
        <>
          {/* This year's summary */}
          {summary ? (
            <div className="space-y-3">
              <p className="text-sm font-semibold text-slate-700">{t.thisYear.replace("{y}", String(summary.year))}</p>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                <SummaryTile icon={Sprout} label={t.seasons} value={String(summary.seasonCount)} sub={`${summary.totalAreaAcres} ${t.acres}`} />
                <SummaryTile icon={ReceiptText} label={t.cost} value={inr(summary.totalCost)} />
                <SummaryTile icon={IndianRupee} label={t.revenue} value={inr(summary.totalRevenue)} />
                <SummaryTile
                  icon={TrendingUp}
                  label={t.profit}
                  value={inr(summary.totalProfit)}
                  tone={summary.totalProfit >= 0 ? "text-emerald-700" : "text-rose-700"}
                />
                <SummaryTile icon={BarChart3} label={t.roi} value={pct(summary.roiPct)} />
                <SummaryTile
                  icon={Trophy}
                  label={t.best}
                  value={summary.bestLabel ?? "—"}
                  sub={summary.bestProfitPerAcre !== null ? `${inr(summary.bestProfitPerAcre)}${t.perAcre}` : undefined}
                  small
                />
              </div>
              {summary.unlinkedExpenseTotal > 0 ? (
                <div className="flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
                  <p>{t.unlinked.replace("{v}", inr(summary.unlinkedExpenseTotal))}</p>
                  <Link href="/expense-tracker" className="shrink-0 font-semibold text-amber-900 underline underline-offset-2">
                    {t.openExpenses}
                  </Link>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Pipeline + list */}
          <Card className="p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-semibold text-slate-900">{t.pipeline}</h2>
              <Button onClick={() => setView({ kind: "form", season: null, returnTo: null })} className="py-2">
                <Plus className="h-4 w-4" />
                {t.add}
              </Button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
              <PipelineStep active={filter === "all"} onClick={() => setFilter("all")} label={t.all} count={seasons.length} bar="bg-slate-800" />
              {SEASON_STATUSES.map((s, i) => (
                <PipelineStep
                  key={s}
                  active={filter === s}
                  onClick={() => setFilter(s)}
                  label={statusLabel[s][lang]}
                  count={counts[s]}
                  bar={statusTone[s].bar}
                  arrow={i < SEASON_STATUSES.length - 1}
                />
              ))}
            </div>

            {seasons.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-slate-200 p-8 text-center">
                <Sprout className="mx-auto h-8 w-8 text-emerald-500" />
                <p className="mt-2 font-semibold text-slate-800">{t.emptyTitle}</p>
                <p className="mt-1 text-sm text-slate-500">{t.empty}</p>
                <Button onClick={() => setView({ kind: "form", season: null, returnTo: null })} className="mt-4 py-2">
                  <Plus className="h-4 w-4" />
                  {t.add}
                </Button>
              </div>
            ) : visible.length === 0 ? (
              <p className="mt-5 text-center text-sm text-slate-500">{t.emptyFilter}</p>
            ) : (
              <ul className="mt-4 grid gap-3 md:grid-cols-2">
                {visible.map((s) => {
                  const p = profitById.get(s.id);
                  const tone = statusTone[s.status];
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => setView({ kind: "detail", id: s.id })}
                        className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-emerald-300 hover:bg-emerald-50/40"
                      >
                        <span className={cn("h-10 w-1.5 shrink-0 rounded-full", tone.bar)} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-slate-900">{s.crop}</p>
                            <span className="text-xs text-slate-500">
                              {seasonLabel[s.season][lang]} {s.year}
                            </span>
                            <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-semibold", tone.chip)}>
                              {statusLabel[s.status][lang]}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {s.areaAcres} {t.acres} · {shortDate(s.sowingDate, lang)}
                          </p>
                        </div>
                        {p ? (
                          <div className="text-right">
                            <p className={cn("text-sm font-bold", p.profit >= 0 ? "text-emerald-700" : "text-rose-700")}>{inr(p.profit)}</p>
                            <p className="text-[11px] text-slate-500">
                              {inr(p.perAcre)}
                              {t.perAcre}
                              {p.basis === "projected" ? ` · ${t.projected}` : ""}
                            </p>
                          </div>
                        ) : null}
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {/* Comparison chart */}
          <Card className="p-5">
            <h2 className="text-base font-semibold text-slate-900">{t.compareTitle}</h2>
            <p className="mt-0.5 text-xs text-slate-500">{t.compareSub}</p>
            {chartData.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">{t.compareEmpty}</p>
            ) : (
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} interval={0} angle={chartData.length > 4 ? -20 : 0} textAnchor={chartData.length > 4 ? "end" : "middle"} height={chartData.length > 4 ? 50 : 30} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} width={64} tickFormatter={(v) => inr(Number(v))} />
                    <Tooltip formatter={(v) => [`${inr(Number(v))}${t.perAcre}`, t.profit]} contentStyle={{ borderRadius: 14, border: "1px solid #e2e8f0" }} />
                    {compare ? (
                      <ReferenceLine y={compare.averageProfitPerAcre} stroke="#64748b" strokeDasharray="4 4" label={{ value: t.avg, fontSize: 10, fill: "#64748b", position: "insideTopRight" }} />
                    ) : null}
                    <Bar dataKey="perAcre" radius={[8, 8, 0, 0]}>
                      {chartData.map((d) => (
                        <Cell
                          key={d.name}
                          fill={d.perAcre < 0 ? "#e11d48" : d.best ? "#047857" : "#34d399"}
                          fillOpacity={d.projected ? 0.55 : 1}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

function SummaryTile({
  icon: Icon,
  label,
  value,
  sub,
  tone = "text-slate-900",
  small = false,
}: {
  icon: typeof Sprout;
  label: string;
  value: string;
  sub?: string;
  tone?: string;
  small?: boolean;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
        <Icon className="h-3.5 w-3.5 text-emerald-600" />
        {label}
      </div>
      <p className={cn("mt-1 font-bold", small ? "text-sm" : "text-lg", tone)}>{value}</p>
      {sub ? <p className="text-xs text-slate-500">{sub}</p> : null}
    </Card>
  );
}

function PipelineStep({
  label,
  count,
  bar,
  active,
  onClick,
  arrow = false,
}: {
  label: string;
  count: number;
  bar: string;
  active: boolean;
  onClick: () => void;
  arrow?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative rounded-2xl border p-3 text-left transition",
        active ? "border-emerald-400 bg-emerald-50 ring-1 ring-emerald-300" : "border-slate-200 bg-white hover:bg-slate-50",
      )}
    >
      <span className={cn("block h-1 w-8 rounded-full", bar)} />
      <span className="mt-2 block text-xs font-semibold text-slate-600">{label}</span>
      <span className="block text-xl font-bold text-slate-900">{count}</span>
      {arrow ? <ChevronRight className="absolute right-2 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-slate-300 sm:block" /> : null}
    </button>
  );
}
