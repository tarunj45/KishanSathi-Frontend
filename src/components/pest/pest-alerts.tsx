"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bug,
  CheckCircle2,
  ChevronDown,
  CloudRain,
  Compass,
  Droplets,
  Eye,
  Leaf,
  Loader2,
  MapPin,
  Navigation,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sprout,
  ThermometerSun,
  Trash2,
  TrendingDown,
  TrendingUp,
  Users,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  apiCreatePestReport,
  apiDeletePestReport,
  apiGetPestOverview,
  apiUpdatePestReport,
  type PestAlert,
  type PestOverview,
  type RiskLevel,
  type Severity,
  type Trend,
} from "@/lib/pest-client";
import { getToken, loginHref } from "@/lib/use-auth";
import { useLanguage, type Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Translations                                                        */
/* ------------------------------------------------------------------ */

const strings = {
  en: {
    eyebrow: "Pest alerts",
    title: "Know before the pest reaches your field",
    subtitle:
      "Live risk for your crops, plus every outbreak farmers have reported around you.",
    loading: "Loading pest alerts...",
    unavailable: "Pest alerts are unavailable right now. Please try again later.",
    signIn: "Please sign in to see pest alerts for your farm.",
    signInCta: "Sign in",
    refresh: "Refresh",
    updated: "Updated",
    autoRefresh: "Updates every hour",
    justNow: "just now",
    minsAgo: "{n} min ago",
    hoursAgo: "{n} h ago",

    // Neighbourhood
    around: "Around your farm",
    withinRadius: "Within {n} km",
    farmersInRange: "Farmers connected",
    reportsInRange: "Active reports",
    pestsInRange: "Pests reported",
    nearestReport: "Nearest report",
    noReportsNearby:
      "No pest reports from farmers around you right now. Your risk below is based on live weather.",
    districtsAffected: "Districts affected",

    // Weather strip
    conditions: "Conditions driving risk",
    temperature: "Temperature",
    humidity: "Humidity",
    rain48: "Rain (48 h)",
    soilMoisture: "Soil moisture",

    // Alerts
    alertsTitle: "Your pest risk this week",
    alertsSubtitle: "Highest risk first. Tap a pest for symptoms and treatment.",
    noAlerts:
      "No pest risk to show yet. Add your crops in your profile to get a focused watch-list.",
    riskHigh: "High risk",
    riskMedium: "Watch closely",
    riskLow: "Low risk",
    score: "Risk",
    crops: "Your crops at risk",
    youReported: "You reported this",

    // Drivers
    why: "Why this is flagged",
    driver: {
      temp_favourable: "Temperature {v}°C is ideal for this pest",
      temp_near_range: "Temperature {v}°C is close to its active range",
      humidity_favourable: "Humidity {v}% favours it",
      rain_expected: "{v} mm rain expected in 48 h — spreads fast in wet leaves",
      dry_spell: "Dry spell ahead — this pest builds up in dry weather",
      soil_moisture_high: "Soil moisture {v}% is high — root and stem rot risk",
      season_match: "It is active in this season",
      nearby_outbreak: "Reported {v} km away, within its spread range",
      nearby_severe: "{v} nearby report(s) marked severe",
      no_signal: "No strong signal right now — keep scouting",
    } as Record<string, string>,

    // Nearby detail
    nearbyTitle: "Reported near you",
    reportsFrom: "{r} report(s) from {f} farmer(s)",
    nearestAway: "Nearest {n} km away",
    trendRising: "Rising",
    trendSteady: "Steady",
    trendEasing: "Easing",
    daysAgo: "{n} d ago",
    today: "today",
    yesterday: "yesterday",
    acres: "{n} acre",

    // Detail panel
    scouting: "How to check",
    symptoms: "What you will see",
    organic: "Organic / low-cost control",
    chemical: "Chemical control",
    disclaimer:
      "Advisory only. Confirm the pest before spraying and always follow the label dose and pre-harvest interval.",
    showMore: "Details",
    showLess: "Hide",

    // Report form
    reportCta: "Report a pest",
    reportTitle: "Report a pest on your field",
    reportIntro:
      "Your report warns every farmer within {n} km. Your name and exact location are never shared.",
    pest: "Pest or disease",
    crop: "Crop affected",
    severity: "How bad is it",
    observedOn: "When did you see it",
    areaAffected: "Area affected (acres)",
    notes: "Notes (optional)",
    selectPest: "Select a pest",
    selectCrop: "Select a crop",
    submit: "Send report",
    submitting: "Sending...",
    cancel: "Cancel",
    sevLow: "A few plants",
    sevMedium: "Spreading in patches",
    sevHigh: "Across the field",
    reportSuccess: "Thank you. Farmers near you have been alerted.",

    // My reports
    myReports: "My reports",
    statusActive: "Active",
    statusTreated: "Treated",
    statusResolved: "Resolved",
    markTreated: "Mark treated",
    markResolved: "Mark resolved",
    deleteReport: "Delete",
    noMyReports: "You have not reported any pest yet.",
    confirmDelete: "Delete this report?",
  },
  hi: {
    eyebrow: "कीट चेतावनी",
    title: "कीट खेत तक पहुँचने से पहले जान लें",
    subtitle:
      "आपकी फसलों का सजीव जोखिम, और आपके आसपास किसानों द्वारा बताए गए सभी प्रकोप।",
    loading: "कीट चेतावनी लोड हो रही है...",
    unavailable: "कीट चेतावनी अभी उपलब्ध नहीं है। कृपया बाद में प्रयास करें।",
    signIn: "अपने खेत की कीट चेतावनी देखने के लिए साइन इन करें।",
    signInCta: "साइन इन करें",
    refresh: "रिफ्रेश",
    updated: "अपडेट",
    autoRefresh: "हर घंटे अपडेट होता है",
    justNow: "अभी",
    minsAgo: "{n} मिनट पहले",
    hoursAgo: "{n} घंटे पहले",

    around: "आपके खेत के आसपास",
    withinRadius: "{n} किमी के भीतर",
    farmersInRange: "जुड़े किसान",
    reportsInRange: "सक्रिय रिपोर्ट",
    pestsInRange: "बताए गए कीट",
    nearestReport: "सबसे नजदीकी रिपोर्ट",
    noReportsNearby:
      "आपके आसपास किसानों से अभी कोई कीट रिपोर्ट नहीं है। नीचे का जोखिम सजीव मौसम पर आधारित है।",
    districtsAffected: "प्रभावित जिले",

    conditions: "जोखिम बढ़ाने वाली स्थितियाँ",
    temperature: "तापमान",
    humidity: "आर्द्रता",
    rain48: "बारिश (48 घंटे)",
    soilMoisture: "मिट्टी की नमी",

    alertsTitle: "इस सप्ताह आपका कीट जोखिम",
    alertsSubtitle:
      "सबसे अधिक जोखिम पहले। लक्षण और उपचार के लिए कीट पर टैप करें।",
    noAlerts:
      "अभी कोई कीट जोखिम नहीं है। सटीक सूची के लिए प्रोफाइल में अपनी फसलें जोड़ें।",
    riskHigh: "अधिक जोखिम",
    riskMedium: "सावधानी रखें",
    riskLow: "कम जोखिम",
    score: "जोखिम",
    crops: "जोखिम में आपकी फसलें",
    youReported: "आपने यह बताया है",

    why: "यह क्यों चिह्नित है",
    driver: {
      temp_favourable: "{v}°C तापमान इस कीट के लिए अनुकूल है",
      temp_near_range: "{v}°C तापमान इसके सक्रिय दायरे के करीब है",
      humidity_favourable: "{v}% आर्द्रता इसके अनुकूल है",
      rain_expected: "48 घंटे में {v} मिमी बारिश — गीली पत्ती पर तेजी से फैलता है",
      dry_spell: "आगे सूखा — यह कीट सूखे मौसम में बढ़ता है",
      soil_moisture_high: "मिट्टी की नमी {v}% अधिक — जड़ व तना गलन का खतरा",
      season_match: "यह इस मौसम में सक्रिय रहता है",
      nearby_outbreak: "{v} किमी दूर बताया गया, इसके फैलाव दायरे में",
      nearby_severe: "{v} नजदीकी रिपोर्ट गंभीर बताई गई",
      no_signal: "अभी कोई तेज संकेत नहीं — निगरानी जारी रखें",
    } as Record<string, string>,

    nearbyTitle: "आपके नजदीक बताया गया",
    reportsFrom: "{f} किसानों की {r} रिपोर्ट",
    nearestAway: "सबसे नजदीक {n} किमी दूर",
    trendRising: "बढ़ रहा है",
    trendSteady: "स्थिर",
    trendEasing: "घट रहा है",
    daysAgo: "{n} दिन पहले",
    today: "आज",
    yesterday: "कल",
    acres: "{n} एकड़",

    scouting: "कैसे जाँचें",
    symptoms: "आपको क्या दिखेगा",
    organic: "जैविक / कम लागत नियंत्रण",
    chemical: "रासायनिक नियंत्रण",
    disclaimer:
      "यह केवल सलाह है। छिड़काव से पहले कीट की पुष्टि करें और लेबल की मात्रा व प्रतीक्षा अवधि का पालन करें।",
    showMore: "विवरण",
    showLess: "छिपाएँ",

    reportCta: "कीट की सूचना दें",
    reportTitle: "अपने खेत के कीट की सूचना दें",
    reportIntro:
      "आपकी सूचना {n} किमी के भीतर सभी किसानों को चेतावनी देती है। आपका नाम और सटीक स्थान कभी साझा नहीं होता।",
    pest: "कीट या रोग",
    crop: "प्रभावित फसल",
    severity: "कितना प्रकोप है",
    observedOn: "कब देखा",
    areaAffected: "प्रभावित क्षेत्र (एकड़)",
    notes: "टिप्पणी (वैकल्पिक)",
    selectPest: "कीट चुनें",
    selectCrop: "फसल चुनें",
    submit: "सूचना भेजें",
    submitting: "भेज रहे हैं...",
    cancel: "रद्द करें",
    sevLow: "कुछ पौधों पर",
    sevMedium: "टुकड़ों में फैल रहा है",
    sevHigh: "पूरे खेत में",
    reportSuccess: "धन्यवाद। आपके नजदीक के किसानों को चेतावनी भेज दी गई है।",

    myReports: "मेरी रिपोर्ट",
    statusActive: "सक्रिय",
    statusTreated: "उपचारित",
    statusResolved: "समाधान हो गया",
    markTreated: "उपचारित करें",
    markResolved: "समाधान हुआ",
    deleteReport: "हटाएँ",
    noMyReports: "आपने अभी तक कोई कीट नहीं बताया है।",
    confirmDelete: "यह रिपोर्ट हटानी है?",
  },
};

/** The shape both languages share. Used for every prop that receives `t`. */
type Strings = typeof strings.en;

/* ------------------------------------------------------------------ */
/* Tone maps                                                           */
/* ------------------------------------------------------------------ */

const riskTone: Record<
  RiskLevel,
  { chip: string; ring: string; icon: string; bar: string }
> = {
  high: {
    chip: "bg-rose-100 text-rose-700 border-rose-200",
    ring: "border-rose-200 bg-rose-50",
    icon: "text-rose-600",
    bar: "bg-rose-500",
  },
  medium: {
    chip: "bg-amber-100 text-amber-700 border-amber-200",
    ring: "border-amber-200 bg-amber-50",
    icon: "text-amber-600",
    bar: "bg-amber-500",
  },
  low: {
    chip: "bg-emerald-100 text-emerald-700 border-emerald-200",
    ring: "border-emerald-200 bg-emerald-50",
    icon: "text-emerald-600",
    bar: "bg-emerald-500",
  },
};

const statusTone: Record<string, string> = {
  active: "bg-rose-100 text-rose-700 border-rose-200",
  treated: "bg-amber-100 text-amber-700 border-amber-200",
  resolved: "bg-emerald-100 text-emerald-700 border-emerald-200",
};

const trendIcon: Record<Trend, typeof TrendingUp> = {
  rising: TrendingUp,
  steady: Compass,
  easing: TrendingDown,
};

/* ------------------------------------------------------------------ */
/* Module-level cache                                                  */
/* ------------------------------------------------------------------ */

// The backend rebuilds the feed hourly, so caching for the same hour on the
// client costs nothing extra and makes re-opening the page instant.
const PEST_CACHE_TTL = 60 * 60 * 1000; // 1 hour
const PEST_CACHE_KEY = "kisansathi.pest.cache.v1";

const pestCache: {
  data: PestOverview | null;
  fetchedAt: number;
  inFlight: Promise<PestOverview> | null;
} = { data: null, fetchedAt: 0, inFlight: null };

function persistCache() {
  if (typeof window === "undefined" || !pestCache.data) return;
  try {
    window.localStorage.setItem(
      PEST_CACHE_KEY,
      JSON.stringify({ data: pestCache.data, fetchedAt: pestCache.fetchedAt }),
    );
  } catch {
    // Storage full or blocked — the in-memory cache still works.
  }
}

function hydrateCache() {
  if (typeof window === "undefined" || pestCache.data) return;
  try {
    const raw = window.localStorage.getItem(PEST_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as {
      data: PestOverview;
      fetchedAt: number;
    };
    if (parsed?.data?.neighbourhood) {
      pestCache.data = parsed.data;
      pestCache.fetchedAt = parsed.fetchedAt ?? 0;
    }
  } catch {
    // Corrupt cache — ignore and refetch.
  }
}

const isCacheFresh = () =>
  Boolean(pestCache.data) && Date.now() - pestCache.fetchedAt < PEST_CACHE_TTL;

/**
 * Loads the overview, reusing a fresh cache and sharing in-flight requests.
 * A failed fetch leaves the previous good data intact.
 */
function loadOverview(
  token: string,
  radiusKm: number,
  force = false,
): Promise<PestOverview> {
  if (!force && isCacheFresh() && pestCache.data?.neighbourhood.radiusKm === radiusKm) {
    return Promise.resolve(pestCache.data);
  }
  if (pestCache.inFlight) return pestCache.inFlight;

  const req = apiGetPestOverview(token, radiusKm, 14)
    .then((res) => {
      pestCache.data = res;
      pestCache.fetchedAt = Date.now();
      persistCache();
      return res;
    })
    .finally(() => {
      pestCache.inFlight = null;
    });
  pestCache.inFlight = req;
  return req;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const fill = (template: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce(
    (acc, [key, value]) => acc.replace(`{${key}}`, String(value)),
    template,
  );

function relativeTime(iso: string | null, t: Strings): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const mins = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (mins < 2) return t.justNow;
  if (mins < 60) return fill(t.minsAgo, { n: mins });
  return fill(t.hoursAgo, { n: Math.round(mins / 60) });
}

function daysAgoLabel(days: number, t: Strings): string {
  if (days <= 0) return t.today;
  if (days === 1) return t.yesterday;
  return fill(t.daysAgo, { n: days });
}

function driverText(
  code: string,
  value: number | null,
  t: Strings,
): string {
  const template = t.driver[code] ?? code;
  return fill(template, { v: value === null ? "" : value });
}

const todayIso = () => new Date().toISOString().slice(0, 10);

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export function PestAlerts() {
  const { lang } = useLanguage();
  const t = strings[lang as Lang];

  const [data, setData] = useState<PestOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [radiusKm, setRadiusKm] = useState(200);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const applyResult = useCallback((res: PestOverview) => {
    setData(res);
    setUpdatedAt(new Date(pestCache.fetchedAt));
  }, []);

  // Initial load + reload on manual refresh or radius change.
  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      setNeedsAuth(true);
      return;
    }
    hydrateCache();
    const force = reloadKey > 0;

    // Show cached data instantly when we have any, then refresh silently if it
    // is past the hour. Keeps the screen useful with no spinner flash.
    if (!force && pestCache.data && pestCache.data.neighbourhood.radiusKm === radiusKm) {
      applyResult(pestCache.data);
      setLoading(false);
      if (isCacheFresh()) return;

      let active = true;
      loadOverview(token, radiusKm, true)
        .then((res) => active && applyResult(res))
        .catch(() => {
          // Keep the last good data on a failed background refresh.
        });
      return () => {
        active = false;
      };
    }

    let active = true;
    setLoading(true);
    setError(null);
    loadOverview(token, radiusKm, force)
      .then((res) => active && applyResult(res))
      .catch(
        (err: unknown) =>
          active &&
          setError(err instanceof Error ? err.message : t.unavailable),
      )
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey, radiusKm]);

  // Auto-refresh every hour, matching the backend rebuild cadence. The data on
  // screen stays put until the new feed arrives.
  useEffect(() => {
    const interval = setInterval(() => {
      const token = getToken();
      if (!token) return;
      loadOverview(token, radiusKm, true)
        .then(applyResult)
        .catch(() => {
          // Ignore — keep the last good feed until the next tick succeeds.
        });
    }, PEST_CACHE_TTL);
    return () => clearInterval(interval);
  }, [radiusKm, applyResult]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(id);
  }, [toast]);

  const refreshNow = useCallback(() => {
    const token = getToken();
    if (!token) return;
    loadOverview(token, radiusKm, true).then(applyResult).catch(() => {});
  }, [radiusKm, applyResult]);

  const handleReported = useCallback(
    (message: string) => {
      setShowForm(false);
      setToast(message);
      refreshNow();
    },
    [refreshNow],
  );

  const hood = data?.neighbourhood;
  const alerts = data?.alerts ?? [];
  const highRisk = useMemo(
    () => alerts.filter((a) => a.riskLevel === "high").length,
    [alerts],
  );

  /* --- Guards ---------------------------------------------------- */

  if (needsAuth) {
    return (
      <Card className="p-8 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-emerald-600" />
        <p className="mt-4 text-sm font-medium text-slate-700">{t.signIn}</p>
        <a
          href={loginHref("/pest-alerts")}
          className="mt-4 inline-flex items-center justify-center rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          {t.signInCta}
        </a>
      </Card>
    );
  }

  if (loading && !data) {
    return (
      <Card className="flex items-center justify-center gap-3 p-12">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
        <span className="text-sm text-slate-600">{t.loading}</span>
      </Card>
    );
  }

  if (error && !data) {
    return (
      <Card className="p-8 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-rose-500" />
        <p className="mt-4 text-sm text-slate-700">{error}</p>
        <Button
          variant="secondary"
          className="mt-4"
          onClick={() => setReloadKey((k) => k + 1)}
        >
          <RefreshCw className="h-4 w-4" />
          {t.refresh}
        </Button>
      </Card>
    );
  }

  /* --- Screen ---------------------------------------------------- */

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge>{t.eyebrow}</Badge>
          <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
            {t.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">{t.subtitle}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
              <RefreshCw className="h-4 w-4" />
              {t.refresh}
            </Button>
            <Button onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4" />
              {t.reportCta}
            </Button>
          </div>
          <p className="text-xs text-slate-500">
            {t.updated} {relativeTime(updatedAt?.toISOString() ?? null, t)} ·{" "}
            {t.autoRefresh}
          </p>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Neighbourhood summary */}
      {hood && (
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {t.around}
              </h2>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                <MapPin className="h-4 w-4 text-emerald-600" />
                {hood.locationLabel} · {fill(t.withinRadius, { n: hood.radiusKm })}
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <Navigation className="h-4 w-4 text-emerald-600" />
              <select
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-emerald-400 focus:outline-none"
                aria-label={t.withinRadius.replace("{n}", "")}
              >
                {[50, 100, 200, 300, 500].map((r) => (
                  <option key={r} value={r}>
                    {r} km
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Stat
              icon={Users}
              label={t.farmersInRange}
              value={hood.farmersInRange}
            />
            <Stat
              icon={Bug}
              label={t.reportsInRange}
              value={hood.reportsInRange}
              tone={hood.reportsInRange > 0 ? "alert" : "calm"}
            />
            <Stat icon={ShieldAlert} label={t.pestsInRange} value={hood.pestsInRange} />
            <Stat
              icon={Navigation}
              label={t.nearestReport}
              value={
                hood.nearestReportKm === null
                  ? "—"
                  : `${hood.nearestReportKm} km`
              }
            />
          </div>

          {hood.reportsInRange === 0 && (
            <p className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {t.noReportsNearby}
            </p>
          )}

          {hood.districtsInRange.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {t.districtsAffected}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {hood.districtsInRange.map((d) => (
                  <span
                    key={d}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
                  >
                    {d}
                  </span>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Weather strip */}
      {data && (
        <Card className="p-6">
          <h2 className="text-base font-semibold text-slate-900">
            {t.conditions}
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Stat
              icon={ThermometerSun}
              label={t.temperature}
              value={data.temperatureC === null ? "—" : `${data.temperatureC}°C`}
            />
            <Stat
              icon={Droplets}
              label={t.humidity}
              value={data.humidityPct === null ? "—" : `${data.humidityPct}%`}
            />
            <Stat
              icon={CloudRain}
              label={t.rain48}
              value={
                data.rainNext48hMm === null ? "—" : `${data.rainNext48hMm} mm`
              }
            />
            <Stat
              icon={Sprout}
              label={t.soilMoisture}
              value={
                data.soilMoisturePct === null ? "—" : `${data.soilMoisturePct}%`
              }
            />
          </div>
        </Card>
      )}

      {/* Alerts */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {t.alertsTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{t.alertsSubtitle}</p>
          </div>
          {highRisk > 0 && (
            <span className={cn("rounded-full border px-3 py-1 text-xs font-semibold", riskTone.high.chip)}>
              {highRisk} · {t.riskHigh}
            </span>
          )}
        </div>

        {alerts.length === 0 ? (
          <Card className="mt-4 p-8 text-center text-sm text-slate-600">
            {t.noAlerts}
          </Card>
        ) : (
          <div className="mt-4 space-y-4">
            {alerts.map((alert) => (
              <AlertCard
                key={alert.pestKey}
                alert={alert}
                lang={lang as Lang}
                t={t}
                open={expanded === alert.pestKey}
                onToggle={() =>
                  setExpanded((prev) =>
                    prev === alert.pestKey ? null : alert.pestKey,
                  )
                }
              />
            ))}
          </div>
        )}
      </div>

      {/* My reports */}
      <MyReports
        reports={data?.myReports ?? []}
        lang={lang as Lang}
        t={t}
        onChanged={refreshNow}
      />

      <p className="text-xs text-slate-500">{t.disclaimer}</p>

      {showForm && data && (
        <ReportForm
          options={data.options}
          radiusKm={radiusKm}
          lang={lang as Lang}
          t={t}
          onClose={() => setShowForm(false)}
          onDone={() => handleReported(t.reportSuccess)}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sub-components                                                      */
/* ------------------------------------------------------------------ */

function Stat({
  icon: Icon,
  label,
  value,
  tone = "calm",
}: {
  icon: typeof Users;
  label: string;
  value: string | number;
  tone?: "calm" | "alert";
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <Icon
        className={cn(
          "h-4 w-4",
          tone === "alert" ? "text-rose-600" : "text-emerald-600",
        )}
      />
      <p className="mt-2 text-xl font-bold text-slate-900">{value}</p>
      <p className="mt-0.5 text-xs text-slate-600">{label}</p>
    </div>
  );
}

function AlertCard({
  alert,
  lang,
  t,
  open,
  onToggle,
}: {
  alert: PestAlert;
  lang: Lang;
  t: Strings;
  open: boolean;
  onToggle: () => void;
}) {
  const tone = riskTone[alert.riskLevel];
  const riskLabel =
    alert.riskLevel === "high"
      ? t.riskHigh
      : alert.riskLevel === "medium"
        ? t.riskMedium
        : t.riskLow;

  const name = lang === "hi" ? alert.nameHi : alert.name;
  const scouting = lang === "hi" ? alert.scoutingHi : alert.scouting;
  const symptoms = lang === "hi" ? alert.symptomsHi : alert.symptoms;
  const organic =
    lang === "hi" ? alert.control.organicHi : alert.control.organic;
  const chemical =
    lang === "hi" ? alert.control.chemicalHi : alert.control.chemical;

  const TrendIcon = alert.nearby ? trendIcon[alert.nearby.trend] : Compass;
  const trendLabel = alert.nearby
    ? alert.nearby.trend === "rising"
      ? t.trendRising
      : alert.nearby.trend === "easing"
        ? t.trendEasing
        : t.trendSteady
    : "";

  return (
    <Card className={cn("overflow-hidden border", open && tone.ring)}>
      <div className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              className={cn(
                "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border",
                tone.ring,
              )}
            >
              <Bug className={cn("h-5 w-5", tone.icon)} />
            </span>
            <div>
              <h3 className="text-base font-semibold text-slate-900">{name}</h3>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                    tone.chip,
                  )}
                >
                  {riskLabel}
                </span>
                {alert.reportedByMe && (
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {t.youReported}
                  </span>
                )}
                {alert.nearby && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    <TrendIcon className="h-3 w-3" />
                    {trendLabel}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="text-right">
            <p className="text-xs font-medium text-slate-500">{t.score}</p>
            <p className="text-2xl font-bold text-slate-900">
              {alert.riskScore}
              <span className="text-sm font-medium text-slate-400">/100</span>
            </p>
          </div>
        </div>

        {/* Risk bar */}
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={cn("h-full rounded-full transition-all", tone.bar)}
            style={{ width: `${alert.riskScore}%` }}
            role="progressbar"
            aria-valuenow={alert.riskScore}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${name}: ${riskLabel}`}
          />
        </div>

        {alert.crops.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {t.crops}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {alert.crops.map((crop) => (
                <span
                  key={crop}
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                >
                  <Leaf className="h-3 w-3" />
                  {crop}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Why */}
        {alert.drivers.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {t.why}
            </p>
            <ul className="mt-2 space-y-1.5">
              {alert.drivers.map((d) => (
                <li
                  key={d.code}
                  className="flex items-start gap-2 text-sm text-slate-700"
                >
                  <span
                    className={cn(
                      "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                      riskTone[d.severity].bar,
                    )}
                  />
                  {driverText(d.code, d.value, t)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Nearby */}
        {alert.nearby && (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900">
                {t.nearbyTitle}
              </p>
              <p className="text-xs font-medium text-slate-600">
                {fill(t.reportsFrom, {
                  r: alert.nearby.reportCount,
                  f: alert.nearby.farmerCount,
                })}{" "}
                · {fill(t.nearestAway, { n: alert.nearby.nearestKm })}
              </p>
            </div>
            <ul className="mt-3 space-y-2">
              {alert.nearby.sightings.map((s, i) => (
                <li
                  key={`${s.distanceKm}-${s.observedOn}-${i}`}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-700"
                >
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                    <Navigation className="h-3 w-3 text-emerald-600" />
                    {s.distanceKm} km {s.direction}
                  </span>
                  {s.place && <span>{s.place}</span>}
                  {s.cropName && (
                    <span className="text-slate-500">{s.cropName}</span>
                  )}
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 font-medium",
                      riskTone[s.severity].chip,
                    )}
                  >
                    {s.severity === "high"
                      ? t.sevHigh
                      : s.severity === "medium"
                        ? t.sevMedium
                        : t.sevLow}
                  </span>
                  <span className="text-slate-500">
                    {daysAgoLabel(s.daysAgo, t)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
        >
          {open ? t.showLess : t.showMore}
          <ChevronDown
            className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
          />
        </button>
      </div>

      {open && (
        <div className="space-y-4 border-t border-slate-200 bg-slate-50/60 p-5">
          {scouting && (
            <Section icon={Eye} title={t.scouting}>
              <p className="text-sm text-slate-700">{scouting}</p>
            </Section>
          )}
          {symptoms.length > 0 && (
            <Section icon={AlertTriangle} title={t.symptoms}>
              <Bullets items={symptoms} />
            </Section>
          )}
          {organic.length > 0 && (
            <Section icon={Leaf} title={t.organic}>
              <Bullets items={organic} tone="emerald" />
            </Section>
          )}
          {chemical.length > 0 && (
            <Section icon={ShieldAlert} title={t.chemical}>
              <Bullets items={chemical} tone="amber" />
            </Section>
          )}
        </div>
      )}
    </Card>
  );
}

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Eye;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
        <Icon className="h-3.5 w-3.5 text-emerald-600" />
        {title}
      </p>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function Bullets({
  items,
  tone = "slate",
}: {
  items: string[];
  tone?: "slate" | "emerald" | "amber";
}) {
  const dot =
    tone === "emerald"
      ? "bg-emerald-500"
      : tone === "amber"
        ? "bg-amber-500"
        : "bg-slate-400";
  return (
    <ul className="space-y-1.5">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
          <span className={cn("mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full", dot)} />
          {item}
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* My reports                                                          */
/* ------------------------------------------------------------------ */

function MyReports({
  reports,
  lang,
  t,
  onChanged,
}: {
  reports: PestOverview["myReports"];
  lang: Lang;
  t: Strings;
  onChanged: () => void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const mutate = async (
    id: string,
    action: () => Promise<unknown>,
  ) => {
    const token = getToken();
    if (!token) return;
    setBusyId(id);
    try {
      await action();
      onChanged();
    } catch {
      // Non-fatal: the next refresh reconciles state with the server.
    } finally {
      setBusyId(null);
    }
  };

  const statusLabel = (status: string) =>
    status === "active"
      ? t.statusActive
      : status === "treated"
        ? t.statusTreated
        : t.statusResolved;

  return (
    <Card className="p-6">
      <h2 className="text-base font-semibold text-slate-900">{t.myReports}</h2>

      {reports.length === 0 ? (
        <p className="mt-3 text-sm text-slate-600">{t.noMyReports}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {reports.map((r) => {
            const busy = busyId === r.id;
            const name =
              (lang === "hi" ? r.pestNameHi : r.pestName) ?? r.pestKey;
            return (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900">{name}</p>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-xs font-medium",
                        statusTone[r.status],
                      )}
                    >
                      {statusLabel(r.status)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {[
                      r.cropName,
                      r.observedOn,
                      r.areaAffectedAcres
                        ? fill(t.acres, { n: r.areaAffectedAcres })
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {r.status === "active" && (
                    <Button
                      variant="secondary"
                      className="px-3 py-2 text-xs"
                      disabled={busy}
                      onClick={() =>
                        mutate(r.id, () =>
                          apiUpdatePestReport(getToken() as string, r.id, {
                            status: "treated",
                          }),
                        )
                      }
                    >
                      {t.markTreated}
                    </Button>
                  )}
                  {r.status !== "resolved" && (
                    <Button
                      variant="secondary"
                      className="px-3 py-2 text-xs"
                      disabled={busy}
                      onClick={() =>
                        mutate(r.id, () =>
                          apiUpdatePestReport(getToken() as string, r.id, {
                            status: "resolved",
                          }),
                        )
                      }
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t.markResolved}
                    </Button>
                  )}
                  <button
                    type="button"
                    aria-label={t.deleteReport}
                    disabled={busy}
                    onClick={() => {
                      if (!window.confirm(t.confirmDelete)) return;
                      void mutate(r.id, () =>
                        apiDeletePestReport(getToken() as string, r.id),
                      );
                    }}
                    className="rounded-xl p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                  >
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Report form                                                         */
/* ------------------------------------------------------------------ */

function ReportForm({
  options,
  radiusKm,
  lang,
  t,
  onClose,
  onDone,
}: {
  options: PestOverview["options"];
  radiusKm: number;
  lang: Lang;
  t: Strings;
  onClose: () => void;
  onDone: () => void;
}) {
  const [pestKey, setPestKey] = useState("");
  const [cropKey, setCropKey] = useState("");
  const [severity, setSeverity] = useState<Severity>("medium");
  const [observedOn, setObservedOn] = useState(todayIso());
  const [area, setArea] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Narrow the crop list to what the chosen pest actually attacks — stops
  // physically impossible reports (bollworm on apple) reaching neighbours.
  const cropChoices = useMemo(() => {
    const pest = options.pests.find((p) => p.key === pestKey);
    if (!pest || pest.crops.length === 0) return options.crops;
    const allowed = new Set(pest.crops);
    return options.crops.filter((c) => allowed.has(c.key));
  }, [pestKey, options]);

  useEffect(() => {
    if (cropKey && !cropChoices.some((c) => c.key === cropKey)) setCropKey("");
  }, [cropChoices, cropKey]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    if (!token || !pestKey) return;
    setSubmitting(true);
    setFormError(null);
    try {
      await apiCreatePestReport(token, {
        pestKey,
        cropKey: cropKey || null,
        severity,
        observedOn: observedOn || null,
        areaAffectedAcres: area ? Number(area) : null,
        notes: notes || null,
      });
      onDone();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : t.unavailable);
    } finally {
      setSubmitting(false);
    }
  };

  const severityLabel: Record<Severity, string> = {
    low: t.sevLow,
    medium: t.sevMedium,
    high: t.sevHigh,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={t.reportTitle}
    >
      <Card className="max-h-[90vh] w-full max-w-lg overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {t.reportTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {fill(t.reportIntro, { n: radiusKm })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <Field label={t.pest} htmlFor="pest-key">
            <select
              id="pest-key"
              required
              value={pestKey}
              onChange={(e) => setPestKey(e.target.value)}
              className={inputClass}
            >
              <option value="">{t.selectPest}</option>
              {options.pests.map((p) => (
                <option key={p.key} value={p.key}>
                  {lang === "hi" ? p.nameHi : p.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label={t.crop} htmlFor="crop-key">
            <select
              id="crop-key"
              value={cropKey}
              onChange={(e) => setCropKey(e.target.value)}
              className={inputClass}
            >
              <option value="">{t.selectCrop}</option>
              {cropChoices.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label={t.severity} htmlFor="severity">
            <div className="grid grid-cols-3 gap-2">
              {(["low", "medium", "high"] as Severity[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={severity === s}
                  onClick={() => setSeverity(s)}
                  className={cn(
                    "rounded-2xl border px-3 py-2.5 text-xs font-semibold transition",
                    severity === s
                      ? riskTone[s].chip
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                  )}
                >
                  {severityLabel[s]}
                </button>
              ))}
            </div>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.observedOn} htmlFor="observed-on">
              <input
                id="observed-on"
                type="date"
                max={todayIso()}
                value={observedOn}
                onChange={(e) => setObservedOn(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label={t.areaAffected} htmlFor="area">
              <input
                id="area"
                type="number"
                min="0"
                step="0.25"
                inputMode="decimal"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>

          <Field label={t.notes} htmlFor="notes">
            <textarea
              id="notes"
              rows={3}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={inputClass}
            />
          </Field>

          {formError && (
            <p
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={onClose}>
              {t.cancel}
            </Button>
            <Button type="submit" disabled={submitting || !pestKey}>
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldAlert className="h-4 w-4" />
              )}
              {submitting ? t.submitting : t.submit}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

const inputClass =
  "w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100";

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
      >
        {label}
      </label>
      {children}
    </div>
  );
}
