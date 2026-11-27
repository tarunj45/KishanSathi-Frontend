"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlarmClock,
  BellRing,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  History,
  Leaf,
  Loader2,
  ShieldCheck,
  Stethoscope,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  SCAN_STATUSES,
  apiDeleteScan,
  apiGetDiseaseStats,
  apiGetScan,
  apiListScans,
  apiUpdateScan,
  type DiseaseScan,
  type DiseaseScanPage,
  type DiseaseStats,
  type ScanStatus,
} from "@/lib/disease-history-client";
import { getToken } from "@/lib/use-auth";
import { useLanguage, type Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Translations                                                        */
/* ------------------------------------------------------------------ */

const strings = {
  en: {
    title: "Scan history & treatment tracker",
    subtitle: "Every scan is saved here. Track treatment until the crop recovers.",
    totalScans: "Total scans",
    healthy: "healthy",
    openCases: "Active cases",
    openHint: "open · treating · worse",
    recoveryRate: "Recovery rate",
    avgDays: "avg {d} days to recover",
    noRecovery: "No recovered cases yet",
    followUps: "Follow-ups due",
    followHint: "check these fields today",
    dueBanner: "Follow-up due",
    overdue: "{d} days overdue",
    dueToday: "due today",
    monthly: "Scans per month",
    monthlyHint: "Last 6 months",
    scans: "All scans",
    diseased: "Diseased",
    topDiseases: "Most common problems",
    cropsAffected: "Crops scanned",
    noneYet: "Nothing here yet.",
    filterAll: "All",
    allCrops: "All crops",
    empty: "No scans yet. Upload a crop photo above — every result is saved here automatically.",
    emptyFiltered: "No scans match this filter.",
    healthyBadge: "Healthy",
    confidence: "confidence",
    page: "Page {p} of {n}",
    loadError: "Could not load your scan history. Please try again.",
    detailTitle: "Scan details",
    keyTreatment: "Key treatment steps",
    keyPrevention: "Prevention",
    trackTitle: "Track treatment",
    status: "Status",
    treatmentApplied: "Treatment applied",
    treatmentPh: "e.g. Sprayed Mancozeb 2.5 g/L on 12 Nov",
    notes: "Notes",
    notesPh: "e.g. New leaves look clean, spots not spreading",
    followUp: "Next check date",
    clearDate: "Clear",
    save: "Save update",
    saving: "Saving...",
    saved: "Saved.",
    del: "Delete scan",
    deleteConfirm: "Delete this scan from your history?",
    close: "Close",
    engine: { gemini: "Gemini Vision AI", "local-model": "Offline AI model" } as Record<string, string>,
    severity: "Severity",
    scannedOn: "Scanned on",
    recoveredOn: "Recovered on",
    healthyNote: "This crop looked healthy — no treatment tracking needed.",
  },
  hi: {
    title: "स्कैन इतिहास और उपचार ट्रैकर",
    subtitle: "हर स्कैन यहाँ सहेजा जाता है। फसल ठीक होने तक उपचार पर नज़र रखें।",
    totalScans: "कुल स्कैन",
    healthy: "स्वस्थ",
    openCases: "सक्रिय मामले",
    openHint: "खुले · इलाज जारी · बिगड़े",
    recoveryRate: "ठीक होने की दर",
    avgDays: "औसतन {d} दिन में ठीक",
    noRecovery: "अभी कोई मामला ठीक नहीं हुआ",
    followUps: "जाँच बाकी",
    followHint: "आज इन खेतों को देखें",
    dueBanner: "दोबारा जाँच का समय",
    overdue: "{d} दिन देर",
    dueToday: "आज जाँचें",
    monthly: "महीनेवार स्कैन",
    monthlyHint: "पिछले 6 महीने",
    scans: "सभी स्कैन",
    diseased: "रोगग्रस्त",
    topDiseases: "सबसे आम समस्याएँ",
    cropsAffected: "स्कैन की गई फसलें",
    noneYet: "अभी कुछ नहीं।",
    filterAll: "सभी",
    allCrops: "सभी फसलें",
    empty: "अभी कोई स्कैन नहीं। ऊपर फसल की फोटो डालें — हर परिणाम अपने-आप यहाँ सहेजा जाएगा।",
    emptyFiltered: "इस फ़िल्टर से कोई स्कैन नहीं मिला।",
    healthyBadge: "स्वस्थ",
    confidence: "भरोसा",
    page: "पेज {p} / {n}",
    loadError: "आपका स्कैन इतिहास लोड नहीं हो सका। कृपया फिर कोशिश करें।",
    detailTitle: "स्कैन विवरण",
    keyTreatment: "मुख्य उपचार कदम",
    keyPrevention: "बचाव",
    trackTitle: "उपचार दर्ज करें",
    status: "स्थिति",
    treatmentApplied: "किया गया उपचार",
    treatmentPh: "जैसे 12 नवंबर को मैनकोज़ेब 2.5 ग्राम/लीटर छिड़का",
    notes: "टिप्पणी",
    notesPh: "जैसे नई पत्तियाँ साफ़ हैं, धब्बे नहीं फैल रहे",
    followUp: "अगली जाँच की तारीख",
    clearDate: "हटाएँ",
    save: "अपडेट सहेजें",
    saving: "सहेजा जा रहा है...",
    saved: "सहेज लिया।",
    del: "स्कैन हटाएँ",
    deleteConfirm: "यह स्कैन इतिहास से हटाएँ?",
    close: "बंद करें",
    engine: { gemini: "जेमिनी विज़न एआई", "local-model": "ऑफ़लाइन एआई मॉडल" } as Record<string, string>,
    severity: "गंभीरता",
    scannedOn: "स्कैन तारीख",
    recoveredOn: "ठीक हुआ",
    healthyNote: "यह फसल स्वस्थ दिखी — उपचार ट्रैक करने की ज़रूरत नहीं।",
  },
};

const STATUS_META: Record<ScanStatus, { en: string; hi: string; cls: string; dot: string }> = {
  open: { en: "Open", hi: "खुला", cls: "border-sky-200 bg-sky-50 text-sky-700", dot: "bg-sky-500" },
  treating: { en: "Treating", hi: "इलाज जारी", cls: "border-amber-200 bg-amber-50 text-amber-800", dot: "bg-amber-500" },
  worse: { en: "Worse", hi: "बिगड़ा", cls: "border-rose-200 bg-rose-50 text-rose-700", dot: "bg-rose-500" },
  recovered: { en: "Recovered", hi: "ठीक हुआ", cls: "border-emerald-200 bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
};

function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}

function formatDate(iso: string | null, lang: Lang): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StatusBadge({ scan, lang, t }: { scan: Pick<DiseaseScan, "status" | "isHealthy">; lang: Lang; t: (typeof strings)["en"] }) {
  if (scan.isHealthy) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
        <ShieldCheck className="h-3 w-3" />
        {t.healthyBadge}
      </span>
    );
  }
  const m = STATUS_META[scan.status] ?? STATUS_META.open;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold", m.cls)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", m.dot)} />
      {m[lang]}
    </span>
  );
}

function Thumb({ src, size = 56, alt }: { src: string | null; size?: number; alt: string }) {
  if (!src) {
    return (
      <span
        className="flex shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"
        style={{ width: size, height: size }}
      >
        <Leaf className="h-5 w-5" />
      </span>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      unoptimized
      className="shrink-0 rounded-xl object-cover"
      style={{ width: size, height: size }}
    />
  );
}

function StatCard({
  label,
  value,
  hint,
  icon,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
  tone: "emerald" | "amber" | "sky" | "rose";
}) {
  const tones = {
    emerald: "bg-emerald-100 text-emerald-700",
    amber: "bg-amber-100 text-amber-700",
    sky: "bg-sky-100 text-sky-700",
    rose: "bg-rose-100 text-rose-700",
  };
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <span className={cn("inline-flex h-8 w-8 items-center justify-center rounded-xl", tones[tone])}>{icon}</span>
      </div>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
      <p className="text-[11px] text-slate-500">{hint}</p>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Detail panel                                                        */
/* ------------------------------------------------------------------ */

function ScanDetail({
  scanId,
  onClose,
  onChanged,
  lang,
}: {
  scanId: string;
  onClose: () => void;
  onChanged: () => void;
  lang: Lang;
}) {
  const t = strings[lang];
  const [scan, setScan] = useState<DiseaseScan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<ScanStatus>("open");
  const [treatment, setTreatment] = useState("");
  const [notes, setNotes] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) return;
    let cancelled = false;
    apiGetScan(token, scanId)
      .then((s) => {
        if (cancelled) return;
        setScan(s);
        setStatus(s.status);
        setTreatment(s.treatmentApplied ?? "");
        setNotes(s.notes ?? "");
        setFollowUp(s.followUpDate ?? "");
      })
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : t.loadError));
    return () => {
      cancelled = true;
    };
  }, [scanId, t.loadError]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const save = async () => {
    const token = getToken();
    if (!token || !scan) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const next = await apiUpdateScan(token, scan.id, {
        status,
        treatmentApplied: treatment.trim() || null,
        notes: notes.trim() || null,
        followUpDate: followUp || null,
      });
      setScan(next);
      setSaved(true);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    const token = getToken();
    if (!token || !scan || !window.confirm(t.deleteConfirm)) return;
    setDeleting(true);
    try {
      await apiDeleteScan(token, scan.id);
      onChanged();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loadError);
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:max-w-2xl sm:rounded-3xl sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-slate-900">{t.detailTitle}</h3>
          <button type="button" onClick={onClose} aria-label={t.close} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        {!scan ? (
          error ? (
            <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>
          ) : (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
            </div>
          )
        ) : (
          <div className="mt-4 space-y-5">
            <div className="flex flex-col gap-4 sm:flex-row">
              <Thumb src={scan.thumbnail} size={128} alt={scan.diseaseName} />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-lg font-bold text-slate-900">{scan.diseaseName}</p>
                  <StatusBadge scan={scan} lang={lang} t={t} />
                </div>
                <p className="text-sm text-slate-600">
                  {scan.crop} · {Math.round(scan.confidence * 100)}% {t.confidence}
                </p>
                <p className="text-xs text-slate-500">
                  {t.scannedOn}: {formatDate(scan.createdAt, lang)} · {t.engine[scan.engine] ?? scan.engine}
                </p>
                {scan.severity ? (
                  <p className="text-xs text-slate-500">
                    {t.severity}: <b className="text-slate-700">{scan.severity}</b>
                  </p>
                ) : null}
                {scan.recoveredAt ? (
                  <p className="text-xs font-semibold text-emerald-700">
                    {t.recoveredOn}: {formatDate(scan.recoveredAt, lang)}
                  </p>
                ) : null}
              </div>
            </div>

            {scan.treatmentPoints.length ? (
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <Stethoscope className="h-4 w-4 text-emerald-600" />
                  {t.keyTreatment}
                </p>
                <ul className="mt-2 space-y-1.5">
                  {scan.treatmentPoints.map((p) => (
                    <li key={p} className="rounded-xl border border-emerald-100 bg-emerald-50/60 px-3 py-2 text-sm text-emerald-900">
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {scan.preventionPoints.length ? (
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  {t.keyPrevention}
                </p>
                <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {scan.preventionPoints.map((p) => (
                    <li key={p} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700">
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {scan.isHealthy ? (
              <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{t.healthyNote}</p>
            ) : (
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-sm font-bold text-slate-900">{t.trackTitle}</p>
                <p className="mt-3 text-xs font-semibold text-slate-700">{t.status}</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {SCAN_STATUSES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStatus(s)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                        status === s ? STATUS_META[s].cls + " ring-2 ring-offset-1 ring-emerald-300" : "border-slate-200 text-slate-600 hover:bg-slate-50",
                      )}
                    >
                      {STATUS_META[s][lang]}
                    </button>
                  ))}
                </div>
                <label className="mt-3 block">
                  <span className="text-xs font-semibold text-slate-700">{t.treatmentApplied}</span>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={treatment}
                    onChange={(e) => setTreatment(e.target.value)}
                    placeholder={t.treatmentPh}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </label>
                <label className="mt-3 block">
                  <span className="text-xs font-semibold text-slate-700">{t.notes}</span>
                  <textarea
                    rows={2}
                    maxLength={2000}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t.notesPh}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </label>
                <label className="mt-3 block">
                  <span className="text-xs font-semibold text-slate-700">{t.followUp}</span>
                  <div className="mt-1 flex gap-2">
                    <input
                      type="date"
                      value={followUp}
                      onChange={(e) => setFollowUp(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none sm:w-56"
                    />
                    {followUp ? (
                      <button type="button" onClick={() => setFollowUp("")} className="text-xs font-semibold text-slate-500 hover:text-slate-700">
                        {t.clearDate}
                      </button>
                    ) : null}
                  </div>
                </label>
              </div>
            )}

            {error ? <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}
            {saved ? <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{t.saved}</p> : null}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
              <Button type="button" variant="ghost" onClick={() => void remove()} disabled={deleting} className="text-rose-600 hover:bg-rose-50">
                {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                {t.del}
              </Button>
              {!scan.isHealthy ? (
                <Button type="button" onClick={() => void save()} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  {saving ? t.saving : t.save}
                </Button>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

export function DiseaseHistory({ refreshKey = 0 }: { refreshKey?: number }) {
  const { lang } = useLanguage();
  const t = strings[lang];

  const [stats, setStats] = useState<DiseaseStats | null>(null);
  const [page, setPage] = useState<DiseaseScanPage | null>(null);
  const [pageNo, setPageNo] = useState(1);
  const [statusFilter, setStatusFilter] = useState<ScanStatus | "">("");
  const [cropFilter, setCropFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [listLoading, setListLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const load = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    setListLoading(true);
    try {
      const [s, p] = await Promise.all([
        apiGetDiseaseStats(token, 6),
        apiListScans(token, { status: statusFilter, crop: cropFilter, page: pageNo, pageSize: 8 }),
      ]);
      setStats(s);
      setPage(p);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setLoading(false);
      setListLoading(false);
    }
  }, [statusFilter, cropFilter, pageNo, t.loadError]);

  useEffect(() => {
    void load();
  }, [load, refreshKey, tick]);

  // A new detection lands on page 1.
  useEffect(() => {
    if (refreshKey > 0) setPageNo(1);
  }, [refreshKey]);

  if (loading) {
    return (
      <Card className="flex h-40 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      </Card>
    );
  }

  const activeCases = (stats?.openCases ?? 0) + (stats?.treatingCases ?? 0) + (stats?.worseCases ?? 0);
  const hasMonthly = (stats?.byMonth ?? []).some((m) => m.scans > 0);
  const chartData = (stats?.byMonth ?? []).map((m) => ({ label: m.label, [t.scans]: m.scans, [t.diseased]: m.diseased }));

  return (
    <section className="flex w-full flex-col gap-5">
      <header className="flex items-center gap-3">
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white">
          <History className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t.title}</h2>
          <p className="text-sm text-slate-500">{t.subtitle}</p>
        </div>
      </header>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{error}</div>
      ) : null}

      {/* Follow-up due banner */}
      {stats && stats.dueList.length > 0 ? (
        <Card className="border-amber-300 bg-amber-50/70 p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-amber-900">
            <BellRing className="h-4 w-4" />
            {t.dueBanner} ({stats.followUpsDue})
          </p>
          <ul className="mt-3 flex flex-col gap-2">
            {stats.dueList.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => setSelected(d.id)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-amber-200 bg-white p-2.5 text-left hover:border-amber-400"
                >
                  <Thumb src={d.thumbnail} size={40} alt={d.diseaseName} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{d.diseaseName}</p>
                    <p className="text-xs text-slate-500">{d.crop}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                    {d.daysOverdue > 0 ? fmt(t.overdue, { d: d.daysOverdue }) : t.dueToday}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label={t.totalScans}
          value={String(stats?.totalScans ?? 0)}
          hint={`${stats?.healthyScans ?? 0} ${t.healthy}`}
          icon={<Activity className="h-4 w-4" />}
          tone="sky"
        />
        <StatCard label={t.openCases} value={String(activeCases)} hint={t.openHint} icon={<Stethoscope className="h-4 w-4" />} tone="rose" />
        <StatCard
          label={t.recoveryRate}
          value={stats?.recoveryRate != null ? `${stats.recoveryRate}%` : "—"}
          hint={stats?.avgRecoveryDays != null ? fmt(t.avgDays, { d: stats.avgRecoveryDays }) : t.noRecovery}
          icon={<TrendingUp className="h-4 w-4" />}
          tone="emerald"
        />
        <StatCard
          label={t.followUps}
          value={String(stats?.followUpsDue ?? 0)}
          hint={t.followHint}
          icon={<AlarmClock className="h-4 w-4" />}
          tone="amber"
        />
      </div>

      {/* Charts */}
      {stats && stats.totalScans > 0 ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Card className="p-4 sm:p-5">
            <p className="text-sm font-bold text-slate-900">{t.monthly}</p>
            <p className="text-xs text-slate-500">{t.monthlyHint}</p>
            {hasMonthly ? (
              <div className="mt-3 h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey={t.scans} fill="#a7f3d0" radius={[6, 6, 0, 0]} />
                    <Bar dataKey={t.diseased} fill="#f43f5e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">{t.noneYet}</p>
            )}
          </Card>
          <Card className="p-4 sm:p-5">
            <p className="text-sm font-bold text-slate-900">{t.topDiseases}</p>
            {stats.topDiseases.length ? (
              <ul className="mt-3 space-y-2">
                {stats.topDiseases.map((d) => (
                  <li key={d.name}>
                    <div className="flex justify-between text-xs">
                      <span className="truncate font-medium text-slate-700">{d.name}</span>
                      <span className="font-semibold text-slate-900">{d.count}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                      <div
                        className="h-1.5 rounded-full bg-rose-400"
                        style={{ width: `${(d.count / Math.max(1, stats.topDiseases[0].count)) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-slate-500">{t.noneYet}</p>
            )}
            <p className="mt-5 text-sm font-bold text-slate-900">{t.cropsAffected}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {stats.cropsAffected.map((c) => (
                <span key={c.crop} className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700">
                  {c.crop} <b>{c.scans}</b>
                  {c.diseased ? <span className="text-rose-600"> · {c.diseased}</span> : null}
                </span>
              ))}
            </div>
          </Card>
        </div>
      ) : null}

      {/* Filters + list */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {(["", ...SCAN_STATUSES] as const).map((s) => (
              <button
                key={s || "all"}
                type="button"
                onClick={() => {
                  setStatusFilter(s);
                  setPageNo(1);
                }}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-semibold transition",
                  statusFilter === s ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-200 text-slate-600 hover:bg-slate-50",
                )}
              >
                {s ? STATUS_META[s][lang] : t.filterAll}
                {s && stats ? ` (${stats.statusBreakdown[s] ?? 0})` : ""}
              </button>
            ))}
          </div>
          {page && page.crops.length > 1 ? (
            <select
              value={cropFilter}
              onChange={(e) => {
                setCropFilter(e.target.value);
                setPageNo(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none"
            >
              <option value="">{t.allCrops}</option>
              {page.crops.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        <div className="relative mt-4">
          {listLoading ? (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60">
              <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
            </div>
          ) : null}
          {!page || page.items.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
              {statusFilter || cropFilter ? t.emptyFiltered : t.empty}
            </p>
          ) : (
            <ul className="grid gap-2.5 md:grid-cols-2">
              {page.items.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(s.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition hover:shadow-sm",
                      s.followUpDue ? "border-amber-300 bg-amber-50/50" : "border-slate-200 bg-white hover:border-emerald-300",
                    )}
                  >
                    <Thumb src={s.thumbnail} alt={s.diseaseName} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-slate-900">{s.diseaseName}</p>
                        <StatusBadge scan={s} lang={lang} t={t} />
                      </div>
                      <p className="text-xs text-slate-500">
                        {s.crop} · {Math.round(s.confidence * 100)}% {t.confidence}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3 w-3" />
                          {formatDate(s.createdAt, lang)}
                        </span>
                        {s.followUpDue ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                            <BellRing className="h-3 w-3" />
                            {t.dueBanner}
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {page && page.pages > 1 ? (
          <div className="mt-4 flex items-center justify-between">
            <button
              type="button"
              disabled={pageNo <= 1}
              onClick={() => setPageNo((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs text-slate-500">{fmt(t.page, { p: page.page, n: page.pages })}</span>
            <button
              type="button"
              disabled={pageNo >= page.pages}
              onClick={() => setPageNo((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </Card>

      {selected ? (
        <ScanDetail
          key={selected}
          scanId={selected}
          lang={lang}
          onClose={() => setSelected(null)}
          onChanged={() => setTick((n) => n + 1)}
        />
      ) : null}
    </section>
  );
}
