"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Droplets,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Sprout,
  Thermometer,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  apiGetCropAdvisory,
  apiGetCropCatalog,
  apiGetCropDetail,
  apiGetCurrentCropAdvisory,
  apiGetProfile,
  type AdvisoryResult,
  type CropCatalog,
  type CropDetail,
  type CropListItem,
  type CurrentCropAdvisory,
  type RecommendationItem,
  type TaskPriority,
  type WaterNeed,
} from "@/lib/auth-client";
import { getToken } from "@/lib/use-auth";
import { useLanguage, type Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

const strings = {
  en: {
    signIn: "Please sign in to view your crop advisory.",
    loadFailed: "Could not load your advisory.",
    addFailed: "Could not add that crop.",
    planFailed: "Could not load the plan.",
    preparing: "Preparing your crop advisory…",
    tryAgain: "Try again",
    yourArea: "Your area",
    refresh: "Refresh",
    loadingLive: "Loading live advisory for",
    yourCropFallback: "your crop",
    currentCrop: "Your current crop",
    days: "days",
    daysShort: "d",
    suitability: "suitability",
    suitabilityCap: "Suitability",
    whatNow: "What to do now",
    soil: "Soil",
    npk: "NPK",
    spacing: "Spacing",
    water: "Water",
    duration: "Duration",
    planRef: "Growing plan & reference",
    whyWorks: "Why it works",
    watchOut: "Watch out for",
    growingSteps: "Growing steps",
    notInCatalog1: "Your current crop",
    notInCatalog2: "could not be found in our catalog. Check your profile settings.",
    moreForArea: "More for your area",
    cropsScroll: (n: number) => `${n} crops · scroll →`,
    tapToSee: "Tap to see full advisory",
    hide: "Hide",
    viewAdvisory: "View advisory",
    addCrop: "Add crop",
    addAdvisory: "Add a crop advisory",
    closePicker: "Close picker",
    searchCrops: "Search crops…",
    noCrops: "No crops found.",
    closePlan: "Close plan",
    stepByStep: "Step-by-step",
    whyFits: "Why it fits",
    noRecs: "No recommendations yet",
    noRecsBody:
      "Complete your farm profile so we can give crop advice tailored to your soil, season, and location.",
    water_low: "Low water",
    water_medium: "Medium water",
    water_high: "High water",
    prio_high: "Do now",
    prio_medium: "Soon",
    prio_low: "Routine",
  },
  hi: {
    signIn: "फसल सलाह देखने के लिए कृपया साइन इन करें।",
    loadFailed: "आपकी सलाह लोड नहीं हो सकी।",
    addFailed: "यह फसल नहीं जोड़ी जा सकी।",
    planFailed: "योजना लोड नहीं हो सकी।",
    preparing: "आपकी फसल सलाह तैयार हो रही है…",
    tryAgain: "फिर कोशिश करें",
    yourArea: "आपका क्षेत्र",
    refresh: "ताज़ा करें",
    loadingLive: "इसके लिए ताज़ा सलाह लोड हो रही है:",
    yourCropFallback: "आपकी फसल",
    currentCrop: "आपकी मौजूदा फसल",
    days: "दिन",
    daysShort: " दिन",
    suitability: "उपयुक्तता",
    suitabilityCap: "उपयुक्तता",
    whatNow: "अभी क्या करें",
    soil: "मिट्टी",
    npk: "NPK",
    spacing: "दूरी",
    water: "पानी",
    duration: "अवधि",
    planRef: "खेती की योजना और जानकारी",
    whyWorks: "यह क्यों सही है",
    watchOut: "इनका ध्यान रखें",
    growingSteps: "खेती के चरण",
    notInCatalog1: "आपकी मौजूदा फसल",
    notInCatalog2: "हमारी सूची में नहीं मिली। अपनी प्रोफ़ाइल जाँचें।",
    moreForArea: "आपके क्षेत्र के लिए और फसलें",
    cropsScroll: (n: number) => `${n} फसलें · आगे खिसकाएँ →`,
    tapToSee: "पूरी सलाह देखने के लिए दबाएँ",
    hide: "छिपाएँ",
    viewAdvisory: "सलाह देखें",
    addCrop: "फसल जोड़ें",
    addAdvisory: "फसल की सलाह जोड़ें",
    closePicker: "सूची बंद करें",
    searchCrops: "फसल खोजें…",
    noCrops: "कोई फसल नहीं मिली।",
    closePlan: "योजना बंद करें",
    stepByStep: "चरण-दर-चरण",
    whyFits: "यह क्यों उपयुक्त है",
    noRecs: "अभी कोई सुझाव नहीं",
    noRecsBody:
      "अपनी खेत प्रोफ़ाइल पूरी करें ताकि हम आपकी मिट्टी, सीज़न और स्थान के अनुसार फसल सलाह दे सकें।",
    water_low: "कम पानी",
    water_medium: "मध्यम पानी",
    water_high: "ज़्यादा पानी",
    prio_high: "अभी करें",
    prio_medium: "जल्द",
    prio_low: "नियमित",
  },
};

function waterLabel(need: WaterNeed, lang: Lang) {
  return strings[lang][`water_${need}`];
}

const WATER_ICON_TONE: Record<WaterNeed, string> = {
  low: "text-emerald-600",
  medium: "text-amber-600",
  high: "text-sky-600",
};

function scoreTone(score: number) {
  if (score >= 80) return "bg-emerald-500";
  if (score >= 60) return "bg-lime-500";
  if (score >= 40) return "bg-amber-500";
  return "bg-rose-500";
}

function scoreTextTone(score: number) {
  if (score >= 80) return "text-emerald-700";
  if (score >= 60) return "text-lime-700";
  if (score >= 40) return "text-amber-700";
  return "text-rose-700";
}

const PRIORITY_STYLE: Record<
  TaskPriority,
  { dot: string; chip: string }
> = {
  high: {
    dot: "bg-rose-500",
    chip: "border-rose-200 bg-rose-50 text-rose-700",
  },
  medium: {
    dot: "bg-amber-500",
    chip: "border-amber-200 bg-amber-50 text-amber-700",
  },
  low: {
    dot: "bg-slate-400",
    chip: "border-slate-200 bg-slate-50 text-slate-600",
  },
};

export function CropAdvisory() {
  const { lang } = useLanguage();
  const t = strings[lang];
  const [catalog, setCatalog] = useState<CropCatalog | null>(null);
  const [result, setResult] = useState<AdvisoryResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // The farmer's current/primary crop detail + live "what to do now" advisory.
  const [primaryCrop, setPrimaryCrop] = useState<CropDetail | null>(null);
  const [primaryCropName, setPrimaryCropName] = useState<string | null>(null);
  const [live, setLive] = useState<CurrentCropAdvisory | null>(null);
  // The current-crop panel loads separately so it never blocks the whole page.
  const [primaryLoading, setPrimaryLoading] = useState(false);

  // Extra crops added manually for the same area.
  const [extras, setExtras] = useState<RecommendationItem[]>([]);
  const [addingKey, setAddingKey] = useState<string | null>(null);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState("");

  // Expanded detail for any card in the strip.
  const [detail, setDetail] = useState<CropDetail | null>(null);
  // Only the setter is needed; the strip shows its own per-card spinner.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [_detailLoading, setDetailLoading] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const stripRef = useRef<HTMLDivElement>(null);

  const loadAll = async () => {
    const token = getToken();
    if (!token) {
      setError(t.signIn);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [cat, adv, profile] = await Promise.all([
        catalog ? Promise.resolve(catalog) : apiGetCropCatalog(token),
        apiGetCropAdvisory(token, { limit: 8 }),
        apiGetProfile(token),
      ]);
      setCatalog(cat);
      setResult(adv);
      setExtras([]);
      setDetail(null);
      setActiveKey(null);
      setLive(null);
      setPrimaryCrop(null);

      // The main page is ready now — stop the full-page spinner immediately.
      setLoading(false);

      // Identify the primary crop and load its live advisory separately so a
      // slow weather lookup never blocks the recommendations above.
      const primaryCrops = profile?.primary_crops ?? [];
      if (primaryCrops.length > 0) {
        setPrimaryCropName(primaryCrops[0]);
        void loadPrimary(token);
      } else {
        setPrimaryCropName(null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t.loadFailed,
      );
      setLoading(false);
    }
  };

  // Loads the current-crop live advisory. The response already carries the
  // growing-plan fields, so a single call fills both the tasks and the plan —
  // no second (weather-triggering) round trip.
  const loadPrimary = async (token: string) => {
    setPrimaryLoading(true);
    try {
      const liveAdv = await apiGetCurrentCropAdvisory(token);
      setLive(liveAdv);
      setPrimaryCrop({
        cropKey: liveAdv.cropKey,
        name: liveAdv.name,
        category: liveAdv.category,
        score: liveAdv.score,
        reasons: liveAdv.reasons,
        cautions: liveAdv.cautions,
        durationDays: liveAdv.durationDays,
        waterNeed: liveAdv.waterNeed,
        seasons: liveAdv.seasons,
        npk: liveAdv.npk,
        spacing: liveAdv.spacing,
        steps: liveAdv.steps,
        marketNote: null,
      });
    } catch {
      setLive(null);
      setPrimaryCrop(null);
    } finally {
      setPrimaryLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cards in the horizontal strip: ranked recommendations + extras (minus primary).
  const cards = useMemo<RecommendationItem[]>(() => {
    const base = result?.recommendations ?? [];
    const baseKeys = new Set(base.map((c) => c.cropKey));
    const uniqueExtras = extras.filter((e) => !baseKeys.has(e.cropKey));
    const all = [...base, ...uniqueExtras];
    // Exclude the primary crop from the strip since it's shown above.
    if (primaryCrop) {
      return all.filter((c) => c.cropKey !== primaryCrop.cropKey);
    }
    return all;
  }, [result, extras, primaryCrop]);

  const shownKeys = useMemo(() => {
    const keys = new Set(cards.map((c) => c.cropKey));
    if (primaryCrop) keys.add(primaryCrop.cropKey);
    return keys;
  }, [cards, primaryCrop]);

  const pickable = useMemo(() => {
    if (!catalog) return [];
    const q = search.trim().toLowerCase();
    return catalog.crops.filter((c) => {
      if (shownKeys.has(c.key)) return false;
      if (q && !c.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [catalog, search, shownKeys]);

  const addCrop = async (crop: CropListItem) => {
    const token = getToken();
    if (!token) return;
    setAddingKey(crop.key);
    try {
      const d = await apiGetCropDetail(token, crop.key);
      setExtras((prev) => [
        ...prev,
        {
          cropKey: d.cropKey,
          name: d.name,
          category: d.category,
          score: d.score,
          reasons: d.reasons,
          cautions: d.cautions,
          durationDays: d.durationDays,
          waterNeed: d.waterNeed,
          seasons: d.seasons,
        },
      ]);
      setSearch("");
      setPickerOpen(false);
      requestAnimationFrame(() => {
        stripRef.current?.scrollTo({
          left: stripRef.current.scrollWidth,
          behavior: "smooth",
        });
      });
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : t.addFailed,
      );
    } finally {
      setAddingKey(null);
    }
  };

  const openDetail = async (cropKey: string) => {
    const token = getToken();
    if (!token) return;
    if (activeKey === cropKey) {
      setActiveKey(null);
      setDetail(null);
      return;
    }
    setDetailLoading(cropKey);
    setDetailError(null);
    setActiveKey(cropKey);
    try {
      const data = await apiGetCropDetail(token, cropKey);
      setDetail(data);
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : t.planFailed,
      );
    } finally {
      setDetailLoading(null);
    }
  };

  // ---- Loading state -------------------------------------------------------
  if (loading) {
    return (
      <Card className="flex items-center justify-center gap-3 p-12 text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
        <span className="text-sm">{t.preparing}</span>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-6">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
        <div className="mt-4">
          <Button variant="secondary" onClick={loadAll}>
            <RefreshCw className="h-4 w-4" aria-hidden />
            {t.tryAgain}
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* ---- Conditions bar ---- */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800">
            <MapPin className="h-3.5 w-3.5" />
            {result?.location ?? t.yourArea}
          </span>
          {result?.season && (
            <span className="rounded-full bg-white px-2 py-0.5 text-slate-600 shadow-sm">
              {result.season}
            </span>
          )}
          {result?.soilType && (
            <span className="rounded-full bg-white px-2 py-0.5 text-slate-600 shadow-sm">
              {result.soilType}
            </span>
          )}
          {result?.temperatureC != null && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-slate-600 shadow-sm">
              <Thermometer className="h-3 w-3" />
              {Math.round(result.temperatureC)}°C
            </span>
          )}
          {result?.rainfallMm != null && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-slate-600 shadow-sm">
              <Droplets className="h-3 w-3" />
              {Math.round(result.rainfallMm)} mm
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={loadAll}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition hover:text-emerald-700"
        >
          <RefreshCw className="h-3 w-3" aria-hidden />
          {t.refresh}
        </button>
      </div>

      {/* ---- PRIMARY CROP advisory (your current crop) ---- */}
      {primaryLoading && !primaryCrop ? (
        <Card className="flex items-center gap-3 p-6 text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
          <span className="text-sm">
            {t.loadingLive}{" "}
            <strong>{primaryCropName ?? t.yourCropFallback}</strong>…
          </span>
        </Card>
      ) : primaryCrop ? (
        <Card className="overflow-hidden">
          <div className="border-b border-emerald-100 bg-gradient-to-r from-emerald-50 to-white px-5 py-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              {t.currentCrop}
            </p>
          </div>
          <div className="p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  {primaryCrop.name}
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  {catalog?.categories[primaryCrop.category] ??
                    primaryCrop.category}{" "}
                  · {primaryCrop.durationDays} {t.days} ·{" "}
                  {waterLabel(primaryCrop.waterNeed, lang)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "text-2xl font-bold",
                    scoreTextTone(primaryCrop.score),
                  )}
                >
                  {primaryCrop.score}%
                </span>
                <span className="text-xs text-slate-500">{t.suitability}</span>
              </div>
            </div>

            {/* Progress bar */}
            <div className="mt-4 h-2 rounded-full bg-slate-100">
              <div
                className={cn(
                  "h-2 rounded-full transition-all",
                  scoreTone(primaryCrop.score),
                )}
                style={{ width: `${primaryCrop.score}%` }}
              />
            </div>

            {/* ---- WHAT TO DO NOW (live) ---- */}
            {live && (
              <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">
                    {t.whatNow}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                    {live.condition && (
                      <span className="rounded-full bg-white px-2 py-0.5 shadow-sm">
                        {live.condition}
                      </span>
                    )}
                    {live.rainNext48h != null && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 shadow-sm">
                        <Droplets className="h-3 w-3 text-sky-500" />
                        {Math.round(live.rainNext48h)} mm / 48h
                      </span>
                    )}
                    {live.soilMoisturePct != null && (
                      <span className="rounded-full bg-white px-2 py-0.5 shadow-sm">
                        {t.soil} {live.soilMoisturePct}%
                      </span>
                    )}
                  </div>
                </div>

                <p className="mt-1 text-sm text-emerald-800">
                  {live.headline}
                </p>

                <div className="mt-3 space-y-2">
                  {live.tasks.map((task, i) => {
                    const style = PRIORITY_STYLE[task.priority];
                    return (
                      <div
                        key={i}
                        className="flex gap-3 rounded-xl border border-slate-100 bg-white p-3"
                      >
                        <span
                          className={cn(
                            "mt-1.5 h-2 w-2 flex-shrink-0 rounded-full",
                            style.dot,
                          )}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-slate-800">
                              {task.title}
                            </p>
                            <span
                              className={cn(
                                "rounded-full border px-1.5 py-0.5 text-[10px] font-semibold",
                                style.chip,
                              )}
                            >
                              {t[`prio_${task.priority}`]}
                            </span>
                            <span className="text-[10px] uppercase tracking-wide text-slate-400">
                              {task.category}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                            {task.detail}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quick stats */}
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MiniStat label={t.npk} value={primaryCrop.npk} />
              <MiniStat label={t.spacing} value={primaryCrop.spacing} />
              <MiniStat
                label={t.water}
                value={waterLabel(primaryCrop.waterNeed, lang)}
              />
              <MiniStat
                label={t.duration}
                value={`${primaryCrop.durationDays} ${t.days}`}
              />
            </div>

            {/* Reasons + Cautions */}
            <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t.planRef}
            </p>
            <div className="mt-3 grid gap-4 lg:grid-cols-2">
              {primaryCrop.reasons.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {t.whyWorks}
                  </p>
                  {primaryCrop.reasons.map((r, i) => (
                    <p
                      key={i}
                      className="flex items-start gap-2 text-sm text-slate-700"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-500" />
                      {r}
                    </p>
                  ))}
                </div>
              )}
              {primaryCrop.cautions.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {t.watchOut}
                  </p>
                  {primaryCrop.cautions.map((c, i) => (
                    <p
                      key={i}
                      className="flex items-start gap-2 text-sm text-amber-700"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-500" />
                      {c}
                    </p>
                  ))}
                </div>
              )}
            </div>

            {/* Steps */}
            {primaryCrop.steps.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {t.growingSteps}
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {primaryCrop.steps.map((step, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50 p-3 text-sm text-slate-700"
                    >
                      <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">
                        {i + 1}
                      </span>
                      <span className="leading-snug">{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {primaryCrop.marketNote && (
              <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-800">
                {primaryCrop.marketNote}
              </div>
            )}
          </div>
        </Card>
      ) : primaryCropName ? (
        <Card className="p-5">
          <p className="text-sm text-slate-600">
            <Sprout className="mr-1.5 inline h-4 w-4 text-emerald-600" />
            {t.notInCatalog1} <strong>{primaryCropName}</strong>{" "}
            {t.notInCatalog2}
          </p>
        </Card>
      ) : null}

      {/* ---- HORIZONTAL STRIP: other recommendations + add ---- */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t.moreForArea}
          </p>
          <span className="text-[11px] text-slate-400">
            {t.cropsScroll(cards.length)}
          </span>
        </div>

        {detailError && (
          <div className="mb-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800">
            {detailError}
          </div>
        )}

        <div
          ref={stripRef}
          className="flex snap-x gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]"
        >
          {cards.map((rec) => {
            const isActive = activeKey === rec.cropKey;
            return (
              <button
                key={rec.cropKey}
                type="button"
                onClick={() => openDetail(rec.cropKey)}
                className={cn(
                  "flex w-60 flex-shrink-0 snap-start flex-col rounded-2xl border p-4 text-left transition",
                  isActive
                    ? "border-emerald-400 bg-emerald-50 shadow-md"
                    : "border-slate-200 bg-white hover:border-emerald-200 hover:shadow-sm",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {rec.name}
                  </p>
                  <span
                    className={cn(
                      "text-sm font-bold",
                      scoreTextTone(rec.score),
                    )}
                  >
                    {rec.score}%
                  </span>
                </div>

                <div className="mt-2 h-1.5 rounded-full bg-slate-100">
                  <div
                    className={cn("h-1.5 rounded-full", scoreTone(rec.score))}
                    style={{ width: `${rec.score}%` }}
                  />
                </div>

                <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-500">
                  <span
                    className={cn(
                      "inline-flex items-center gap-0.5",
                      WATER_ICON_TONE[rec.waterNeed],
                    )}
                  >
                    <Droplets className="h-3 w-3" />
                    {waterLabel(rec.waterNeed, lang)}
                  </span>
                  <span>·</span>
                  <span>{rec.durationDays}{t.daysShort}</span>
                </div>

                <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                  {rec.reasons[0] ?? t.tapToSee}
                </p>

                <span className="mt-auto pt-2 inline-flex items-center gap-0.5 text-[11px] font-medium text-emerald-700">
                  {isActive ? t.hide : t.viewAdvisory}
                  <ChevronRight className="h-3 w-3" />
                </span>
              </button>
            );
          })}

          {/* ---- Add crop button ---- */}
          <button
            type="button"
            onClick={() => setPickerOpen((v) => !v)}
            className="flex w-44 flex-shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/30 p-4 transition hover:border-emerald-400 hover:bg-emerald-50"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white">
              <Plus className="h-5 w-5" />
            </span>
            <span className="text-xs font-semibold text-emerald-700">
              {t.addCrop}
            </span>
          </button>
        </div>
      </div>

      {/* ---- Crop picker ---- */}
      {pickerOpen && (
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-800">
              {t.addAdvisory}
            </p>
            <button
              type="button"
              onClick={() => setPickerOpen(false)}
              aria-label={t.closePicker}
              className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="relative mt-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              autoFocus
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-4 text-sm placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              placeholder={t.searchCrops}
              aria-label={t.searchCrops}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="mt-2 flex max-h-48 flex-wrap gap-1.5 overflow-y-auto">
            {pickable.length === 0 ? (
              <p className="text-xs text-slate-500">{t.noCrops}</p>
            ) : (
              pickable.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => addCrop(c)}
                  disabled={addingKey === c.key}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 disabled:opacity-50"
                >
                  {addingKey === c.key ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Plus className="h-3 w-3" />
                  )}
                  {c.name}
                </button>
              ))
            )}
          </div>
        </Card>
      )}

      {/* ---- Expanded detail for strip cards ---- */}
      {detail && activeKey && (
        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {detail.name}
              </h3>
              <p className="text-xs text-slate-500">
                {catalog?.categories[detail.category] ?? detail.category} ·
                {t.suitabilityCap} {detail.score}% · {result?.location}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveKey(null);
                setDetail(null);
              }}
              aria-label={t.closePlan}
              className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <MiniStat label={t.duration} value={`${detail.durationDays} ${t.days}`} />
            <MiniStat label={t.water} value={waterLabel(detail.waterNeed, lang)} />
            <MiniStat label={t.npk} value={detail.npk} />
            <MiniStat label={t.spacing} value={detail.spacing} />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {t.stepByStep}
              </p>
              <ol className="mt-2 space-y-1.5">
                {detail.steps.map((step, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-sm text-slate-700"
                  >
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            <div className="space-y-3">
              {detail.reasons.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {t.whyFits}
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {detail.reasons.map((r, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-sm text-slate-700"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-500" />
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {detail.cautions.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {t.watchOut}
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {detail.cautions.map((c, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-sm text-amber-700"
                      >
                        <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-500" />
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {detail.marketNote && (
                <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-800">
                  {detail.marketNote}
                </div>
              )}
            </div>
          </div>
        </Card>
      )}

      {cards.length === 0 && !primaryCrop && (
        <Card className="flex flex-col items-center gap-2 p-10 text-center">
          <Sprout className="h-9 w-9 text-emerald-500" />
          <p className="text-base font-semibold text-slate-800">
            {t.noRecs}
          </p>
          <p className="max-w-sm text-sm text-slate-500">
            {t.noRecsBody}
          </p>
        </Card>
      )}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-semibold text-slate-800">{value}</p>
    </div>
  );
}

const headerStrings = {
  en: { title: "Crop Advisory", subtitle: "Tailored to your farm and area" },
  hi: { title: "फसल सलाह", subtitle: "आपके खेत और क्षेत्र के अनुसार" },
};

/** Compact bilingual page header used by the crop-recommendation route. */
export function CropAdvisoryHeader() {
  const { lang } = useLanguage();
  const h = headerStrings[lang];
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
        <Sprout className="h-5 w-5" aria-hidden />
      </span>
      <div>
        <h1 className="text-xl font-semibold text-slate-900">{h.title}</h1>
        <p className="text-sm text-slate-500">{h.subtitle}</p>
      </div>
    </div>
  );
}
