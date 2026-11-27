"use client";

import { useState } from "react";
import { Calculator, Loader2, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { apiQuickCalc, type QuickCalcResult } from "@/lib/seasons-client";
import { getToken } from "@/lib/use-auth";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import { inr, pct } from "./profit-shared";

const strings = {
  en: {
    title: "Quick profit calculator",
    subtitle: "Try a what-if before you sow. Nothing is saved.",
    area: "Area (acres)",
    yield: "Expected yield (qtl/acre)",
    price: "Expected price (₹/qtl)",
    costs: "Costs for the whole area (₹)",
    addLine: "Add cost",
    costName: "Cost name",
    amount: "₹",
    calc: "Calculate profit",
    calculating: "Calculating...",
    invalid: "Please enter area greater than 0 and non-negative yield, price and costs.",
    revenue: "Revenue",
    cost: "Total cost",
    profit: "Profit",
    perAcre: "per acre",
    margin: "Margin",
    roi: "Return on cost",
    breakEvenPrice: "Break-even price",
    breakEvenYield: "Break-even yield",
    costPerQtl: "Cost per quintal",
    qtlAcre: "qtl/acre",
    perQtl: "/qtl",
    sensTitle: "What if price or yield changes?",
    sensSub: "Profit for the whole area. Rows: yield change. Columns: price change.",
    yieldCol: "Yield ↓ / Price →",
    base: "your plan",
    presets: ["Seed", "Fertilizer", "Pesticide", "Labour", "Irrigation", "Tractor / machinery"],
  },
  hi: {
    title: "त्वरित लाभ कैलकुलेटर",
    subtitle: "बुवाई से पहले हिसाब लगाकर देखें। कुछ भी सहेजा नहीं जाता।",
    area: "क्षेत्रफल (एकड़)",
    yield: "अनुमानित उपज (क्विंटल/एकड़)",
    price: "अनुमानित भाव (₹/क्विंटल)",
    costs: "पूरे क्षेत्र का खर्च (₹)",
    addLine: "खर्च जोड़ें",
    costName: "खर्च का नाम",
    amount: "₹",
    calc: "लाभ निकालें",
    calculating: "हिसाब हो रहा है...",
    invalid: "कृपया 0 से अधिक क्षेत्रफल और सही उपज, भाव व खर्च भरें।",
    revenue: "आमदनी",
    cost: "कुल खर्च",
    profit: "लाभ",
    perAcre: "प्रति एकड़",
    margin: "मार्जिन",
    roi: "खर्च पर लाभ",
    breakEvenPrice: "बराबरी भाव",
    breakEvenYield: "बराबरी उपज",
    costPerQtl: "प्रति क्विंटल लागत",
    qtlAcre: "क्विंटल/एकड़",
    perQtl: "/क्विंटल",
    sensTitle: "अगर भाव या उपज बदले तो?",
    sensSub: "पूरे क्षेत्र का लाभ। पंक्तियाँ: उपज में बदलाव। कॉलम: भाव में बदलाव।",
    yieldCol: "उपज ↓ / भाव →",
    base: "आपकी योजना",
    presets: ["बीज", "खाद", "कीटनाशक", "मज़दूरी", "सिंचाई", "ट्रैक्टर / मशीन"],
  },
} as const;

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100";

interface Line {
  label: string;
  amount: string;
}

const DEFAULT_AMOUNTS = ["6000", "9000", "3000", "12000", "4000", "6000"];

/** Stateless what-if calculator with a 5x5 price x yield sensitivity heat-table. */
export function QuickCalculator({ lang }: { lang: Lang }) {
  const t = strings[lang];
  const [area, setArea] = useState("2");
  const [yieldPerAcre, setYieldPerAcre] = useState("18");
  const [price, setPrice] = useState("2400");
  const [lines, setLines] = useState<Line[]>(() =>
    strings.en.presets.map((_, i) => ({ label: "", amount: DEFAULT_AMOUNTS[i] })),
  );
  const [result, setResult] = useState<QuickCalcResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lineLabel = (l: Line, i: number) => l.label || t.presets[i] || `${t.costName} ${i + 1}`;

  async function calculate() {
    const token = getToken();
    if (!token) return;
    const a = Number(area);
    const y = Number(yieldPerAcre);
    const p = Number(price);
    const costLines = lines
      .filter((l) => l.amount.trim() !== "")
      .map((l, i) => ({ label: lineLabel(l, i).slice(0, 60), amount: Number(l.amount) }));
    if (!(a > 0) || !(y >= 0) || !(p >= 0) || costLines.some((c) => !(c.amount >= 0))) {
      setError(t.invalid);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      setResult(await apiQuickCalc(token, { areaAcres: a, yieldQtlPerAcre: y, pricePerQtl: p, costLines }));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  // Heat-table colour scale based on the largest absolute profit in the grid.
  const maxAbs = result
    ? Math.max(1, ...result.sensitivity.flatMap((r) => r.profits.map((v) => Math.abs(v))))
    : 1;
  const cellStyle = (v: number) => {
    const alpha = 0.12 + 0.6 * Math.min(1, Math.abs(v) / maxAbs);
    return { backgroundColor: v >= 0 ? `rgba(22,163,74,${alpha})` : `rgba(225,29,72,${alpha})` };
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,420px)_1fr]">
      <Card className="p-5">
        <div className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-emerald-600" />
          <h2 className="text-base font-semibold text-slate-900">{t.title}</h2>
        </div>
        <p className="mt-1 text-sm text-slate-500">{t.subtitle}</p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 xl:grid-cols-1">
          <label className="text-xs font-medium text-slate-600">
            {t.area}
            <input type="number" min={0.1} step="0.1" inputMode="decimal" value={area} onChange={(e) => setArea(e.target.value)} className={cn(inputClass, "mt-1")} />
          </label>
          <label className="text-xs font-medium text-slate-600">
            {t.yield}
            <input type="number" min={0} step="0.5" inputMode="decimal" value={yieldPerAcre} onChange={(e) => setYieldPerAcre(e.target.value)} className={cn(inputClass, "mt-1")} />
          </label>
          <label className="text-xs font-medium text-slate-600">
            {t.price}
            <input type="number" min={0} step="10" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} className={cn(inputClass, "mt-1")} />
          </label>
        </div>

        <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">{t.costs}</p>
        <div className="mt-2 space-y-2">
          {lines.map((l, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                value={l.label}
                placeholder={t.presets[i] ?? t.costName}
                maxLength={60}
                onChange={(e) => setLines((ls) => ls.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                className={cn(inputClass, "min-w-0 flex-1")}
                aria-label={t.costName}
              />
              <input
                type="number"
                min={0}
                step="100"
                inputMode="decimal"
                value={l.amount}
                onChange={(e) => setLines((ls) => ls.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x)))}
                className={cn(inputClass, "w-28")}
                aria-label={t.amount}
              />
              <button
                type="button"
                onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}
                className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                aria-label="Remove"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        {lines.length < 30 ? (
          <button
            type="button"
            onClick={() => setLines((ls) => [...ls, { label: "", amount: "" }])}
            className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
          >
            <Plus className="h-4 w-4" />
            {t.addLine}
          </button>
        ) : null}

        {error ? <p className="mt-3 text-sm text-rose-600">{error}</p> : null}
        <Button onClick={() => void calculate()} disabled={busy} className="mt-4 w-full">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calculator className="h-4 w-4" />}
          {busy ? t.calculating : t.calc}
        </Button>
      </Card>

      <div className="space-y-5">
        {result ? (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Tile label={t.revenue} value={inr(result.revenue)} />
              <Tile label={t.cost} value={inr(result.totalCost)} />
              <Tile
                label={t.profit}
                value={inr(result.profit)}
                sub={`${inr(result.profitPerAcre)} ${t.perAcre}`}
                tone={result.profit >= 0 ? "text-emerald-700" : "text-rose-700"}
              />
              <Tile label={t.margin} value={pct(result.marginPct)} sub={`${t.roi}: ${pct(result.roiPct)}`} />
              <Tile label={t.breakEvenPrice} value={result.breakEvenPrice !== null ? `${inr(result.breakEvenPrice)}${t.perQtl}` : "—"} />
              <Tile label={t.breakEvenYield} value={result.breakEvenYieldPerAcre !== null ? `${result.breakEvenYieldPerAcre} ${t.qtlAcre}` : "—"} />
              <Tile label={t.costPerQtl} value={result.costPerQtl !== null ? inr(result.costPerQtl) : "—"} />
              <Tile label={`${t.cost} ${t.perAcre}`} value={inr(result.costPerAcre)} />
            </div>

            <Card className="p-5">
              <h3 className="text-sm font-semibold text-slate-900">{t.sensTitle}</h3>
              <p className="text-xs text-slate-500">{t.sensSub}</p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[480px] border-separate border-spacing-1 text-center text-xs">
                  <thead>
                    <tr>
                      <th className="px-2 py-1 text-left font-semibold text-slate-500">{t.yieldCol}</th>
                      {result.priceChanges.map((p) => (
                        <th key={p} className="px-2 py-1 font-semibold text-slate-600">
                          {p > 0 ? `+${p}` : p}%
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.sensitivity.map((row) => (
                      <tr key={row.yieldChangePct}>
                        <th className="px-2 py-1 text-left font-semibold text-slate-600">
                          {row.yieldChangePct > 0 ? `+${row.yieldChangePct}` : row.yieldChangePct}%
                        </th>
                        {row.profits.map((v, j) => {
                          const isBase = row.yieldChangePct === 0 && result.priceChanges[j] === 0;
                          return (
                            <td
                              key={j}
                              style={cellStyle(v)}
                              className={cn(
                                "rounded-lg px-2 py-2 font-semibold text-slate-900",
                                isBase && "ring-2 ring-slate-900",
                              )}
                            >
                              {inr(v)}
                              {isBase ? <span className="block text-[10px] font-normal">{t.base}</span> : null}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        ) : (
          <Card className="flex h-full min-h-[200px] items-center justify-center border-dashed p-8 text-center text-sm text-slate-500">
            {t.subtitle}
          </Card>
        )}
      </div>
    </div>
  );
}

function Tile({
  label,
  value,
  sub,
  tone = "text-slate-900",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className={cn("mt-1 text-lg font-bold", tone)}>{value}</p>
      {sub ? <p className="text-xs text-slate-500">{sub}</p> : null}
    </div>
  );
}
