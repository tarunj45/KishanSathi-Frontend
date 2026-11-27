"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarRange, Download, FileText, Loader2, RefreshCw, Sprout } from "lucide-react";

import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { seasonLabel } from "@/components/profit/profit-shared";
import { apiGetAnnualReport, apiGetSeasonReport, type FarmReport } from "@/lib/reports-client";
import { apiListSeasons, type Season } from "@/lib/seasons-client";
import { getToken } from "@/lib/use-auth";
import { useLanguage } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import { ReportDocument } from "./report-document";

const strings = {
  en: {
    eyebrow: "Reports",
    title: "Download farm reports",
    subtitle:
      "A clean, printable summary of your farm for a bank loan, insurance claim, KCC renewal or your own records. Choose a year or a season, then save it as PDF.",
    annual: "Annual report",
    season: "Season report",
    year: "Year",
    pickSeason: "Choose a season",
    noSeasons: "You have no crop seasons yet.",
    addSeason: "Add a season in Profit Calculator",
    download: "Download PDF",
    refresh: "Refresh",
    loading: "Preparing your report...",
    retry: "Try again",
    printHint: "In the print window choose “Save as PDF” as the printer. Use A4 paper.",
  },
  hi: {
    eyebrow: "रिपोर्ट",
    title: "खेती की रिपोर्ट डाउनलोड करें",
    subtitle:
      "बैंक ऋण, बीमा दावा, KCC नवीनीकरण या अपने रिकॉर्ड के लिए आपके खेत का साफ़, प्रिंट करने योग्य सारांश। वर्ष या सीज़न चुनें, फिर PDF के रूप में सहेजें।",
    annual: "वार्षिक रिपोर्ट",
    season: "सीज़न रिपोर्ट",
    year: "वर्ष",
    pickSeason: "सीज़न चुनें",
    noSeasons: "आपके पास अभी कोई फसल सीज़न नहीं है।",
    addSeason: "लाभ कैलकुलेटर में सीज़न जोड़ें",
    download: "PDF डाउनलोड करें",
    refresh: "ताज़ा करें",
    loading: "आपकी रिपोर्ट तैयार हो रही है...",
    retry: "फिर से कोशिश करें",
    printHint: "प्रिंट विंडो में प्रिंटर के रूप में “Save as PDF” चुनें। A4 कागज़ रखें।",
  },
} as const;

/** Report picker (annual or season) + print-ready report with "Download PDF". */
export function ReportsView() {
  const { lang } = useLanguage();
  const t = strings[lang];
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => thisYear - i);

  const [mode, setMode] = useState<"annual" | "season">("annual");
  const [year, setYear] = useState(thisYear);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [seasonId, setSeasonId] = useState<string>("");
  const [report, setReport] = useState<FarmReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load seasons once; honour a ?season=<id> deep link from the profit screen.
  useEffect(() => {
    const token = getToken();
    if (!token) return;
    const fromUrl = new URLSearchParams(window.location.search).get("season");
    if (fromUrl) {
      setMode("season");
      setSeasonId(fromUrl);
    }
    apiListSeasons(token)
      .then((list) => {
        setSeasons(list);
        if (!fromUrl && list.length > 0) setSeasonId(list[0].id);
      })
      .catch(() => setSeasons([]));
  }, []);

  const load = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    if (mode === "season" && !seasonId) {
      setReport(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setReport(
        mode === "annual" ? await apiGetAnnualReport(token, year) : await apiGetSeasonReport(token, seasonId),
      );
    } catch (e) {
      setReport(null);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [mode, year, seasonId]);

  useEffect(() => {
    void load();
  }, [load]);

  const selectClass =
    "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100";

  return (
    <div className="space-y-5">
      <Card className="ks-no-print p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">{t.eyebrow}</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">{t.title}</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">{t.subtitle}</p>

        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end">
          <div className="inline-flex self-start rounded-2xl border border-slate-200 bg-slate-50 p-1">
            {(["annual", "season"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition",
                  mode === m ? "bg-emerald-600 text-white shadow-sm" : "text-slate-600 hover:bg-white",
                )}
              >
                {m === "annual" ? <CalendarRange className="h-4 w-4" /> : <Sprout className="h-4 w-4" />}
                {m === "annual" ? t.annual : t.season}
              </button>
            ))}
          </div>

          <div className="min-w-0 flex-1 sm:max-w-sm">
            {mode === "annual" ? (
              <label className="block text-xs font-medium text-slate-600">
                {t.year}
                <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={selectClass}>
                  {years.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </label>
            ) : seasons.length === 0 ? (
              <div className="text-sm text-slate-600">
                {t.noSeasons}{" "}
                <Link href="/profit-calculator" className="font-semibold text-emerald-700 underline underline-offset-2">
                  {t.addSeason}
                </Link>
              </div>
            ) : (
              <label className="block text-xs font-medium text-slate-600">
                {t.pickSeason}
                <select value={seasonId} onChange={(e) => setSeasonId(e.target.value)} className={selectClass}>
                  {seasons.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.crop} · {seasonLabel[s.season][lang]} {s.year} · {s.areaAcres} ac
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => void load()} disabled={loading} className="py-2">
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
              {t.refresh}
            </Button>
            <button
              type="button"
              onClick={() => window.print()}
              disabled={!report || loading}
              className={buttonStyles("primary", "py-2")}
            >
              <Download className="h-4 w-4" />
              {t.download}
            </button>
          </div>
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <FileText className="h-3.5 w-3.5" />
          {t.printHint}
        </p>
      </Card>

      {loading && !report ? (
        <Card className="ks-no-print flex items-center justify-center gap-2 p-10 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
          {t.loading}
        </Card>
      ) : error ? (
        <Card className="ks-no-print space-y-3 p-8 text-center">
          <p className="text-sm text-rose-600">{error}</p>
          <Button variant="secondary" onClick={() => void load()}>{t.retry}</Button>
        </Card>
      ) : report ? (
        <div className={cn("transition-opacity", loading && "opacity-60")}>
          <ReportDocument report={report} lang={lang} />
        </div>
      ) : null}
    </div>
  );
}
