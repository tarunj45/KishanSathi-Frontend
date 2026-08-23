"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  apiGetMarketOverview,
  type MarketOverview,
} from "@/lib/auth-client";
import { getToken } from "@/lib/use-auth";
import { useLanguage } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import { CropCard } from "./crop-card";
import { CropDetail } from "./crop-detail";

const strings = {
  en: {
    eyebrow: "Market prices",
    title: "Mandi rates & selling advice",
    subtitle:
      "Live-style modal prices with a 7-day trend, last-year comparison and a clear sell / hold / wait call for every crop.",
    loading: "Loading mandi prices...",
    unavailable: "Prices are unavailable right now. Please try again later.",
    refresh: "Refresh",
    yourCrop: "Your crop",
    yourCrops: "Your crops",
    popular: "Popular crops near you",
    popularSub: "Widely-traded crops in your area. Add any to your list.",
    addCrop: "Add crop",
    addAny: "Add another crop",
    empty:
      "No crops selected yet. Add a crop below to track its mandi price and selling advice.",
    live: "Live Agmarknet data",
    reference: "Reference prices",
    prev: "Prev",
    next: "Next",
    page: "Page",
    of: "of",
    note: "Prices are indicative modal rates per quintal. Add a data.gov.in Agmarknet key on the server for live mandi data.",
  },
  hi: {
    eyebrow: "बाज़ार भाव",
    title: "मंडी भाव और बेचने की सलाह",
    subtitle:
      "7-दिन का रुझान, पिछले साल की तुलना और हर फसल के लिए बेचें / रोकें / रुकें की स्पष्ट सलाह के साथ भाव।",
    loading: "मंडी भाव लोड हो रहे हैं...",
    unavailable: "अभी भाव उपलब्ध नहीं हैं। कृपया बाद में पुनः प्रयास करें।",
    refresh: "ताज़ा करें",
    yourCrop: "आपकी फसल",
    yourCrops: "आपकी फसलें",
    popular: "आपके क्षेत्र की लोकप्रिय फसलें",
    popularSub: "आपके क्षेत्र में अधिक बिकने वाली फसलें। किसी को भी जोड़ें।",
    addCrop: "फसल जोड़ें",
    addAny: "दूसरी फसल जोड़ें",
    empty:
      "अभी कोई फसल नहीं चुनी गई। नीचे से फसल जोड़ें और उसका मंडी भाव व सलाह देखें।",
    live: "लाइव Agmarknet डेटा",
    reference: "संदर्भ भाव",
    prev: "पिछला",
    next: "अगला",
    page: "पृष्ठ",
    of: "में से",
    note: "ये प्रति क्विंटल संकेतात्मक भाव हैं। लाइव मंडी डेटा के लिए सर्वर पर data.gov.in Agmarknet कुंजी जोड़ें।",
  },
} as const;

const PAGE_SIZE = 4;

export function MarketView() {
  const { lang } = useLanguage();
  const t = strings[lang];

  const [overview, setOverview] = useState<MarketOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Crops the farmer has explicitly added on top of their profile crops.
  const [addedCrops, setAddedCrops] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [openCrop, setOpenCrop] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      setError(t.unavailable);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    apiGetMarketOverview(token, addedCrops.length ? addedCrops : undefined)
      .then((res) => {
        if (!active) return;
        setOverview(res);
      })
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
  }, [reloadKey, addedCrops]);

  const currentCrops = useMemo(() => overview?.current ?? [], [overview]);
  const popularCrops = useMemo(() => overview?.popular ?? [], [overview]);

  // Names already shown so the picker never offers a duplicate.
  const shownNames = useMemo(
    () =>
      new Set(
        [...currentCrops, ...popularCrops].map((c) => c.crop.toLowerCase()),
      ),
    [currentCrops, popularCrops],
  );

  const addable = useMemo(
    () =>
      (overview?.availableCrops ?? []).filter(
        (c) => !shownNames.has(c.toLowerCase()),
      ),
    [overview?.availableCrops, shownNames],
  );

  const totalPages = Math.max(1, Math.ceil(popularCrops.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageCrops = popularCrops.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE,
  );

  const handleAdd = (crop: string) => {
    setAddedCrops((prev) => (prev.includes(crop) ? prev : [...prev, crop]));
    setPickerOpen(false);
    setPage(0);
  };

  const handleRemove = (crop: string) => {
    setAddedCrops((prev) => prev.filter((c) => c !== crop));
    if (openCrop === crop) setOpenCrop(null);
  };

  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-6">
      {/* Header */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <Badge>{t.eyebrow}</Badge>
            <h1 className="mt-3 text-3xl font-semibold text-slate-900 sm:text-4xl">
              {t.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              {t.subtitle}
            </p>
            {overview ? (
              <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                <span>{overview.location}</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                    overview.live
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-slate-50 text-slate-500",
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      overview.live ? "bg-emerald-500" : "bg-slate-400",
                    )}
                  />
                  {overview.live ? t.live : t.reference}
                </span>
              </p>
            ) : null}
          </div>
          <Button
            variant="secondary"
            onClick={() => setReloadKey((k) => k + 1)}
            disabled={loading}
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            {t.refresh}
          </Button>
        </div>
      </Card>

      {loading ? (
        <Card className="p-8 text-center text-sm text-slate-500">
          {t.loading}
        </Card>
      ) : error && !overview ? (
        <Card className="p-8 text-center text-sm text-rose-600">{error}</Card>
      ) : (
        <>
          {/* Current / your crops — highlighted first */}
          {currentCrops.length === 0 ? (
            <Card className="border-dashed p-6 text-center text-sm text-slate-500">
              {t.empty}
            </Card>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-emerald-600" />
                <p className="text-sm font-semibold text-emerald-700">
                  {currentCrops.length > 1 ? t.yourCrops : t.yourCrop}
                </p>
              </div>
              <div className="grid gap-5">
                {currentCrops.map((crop) => (
                  <CropDetail
                    key={crop.crop}
                    crop={crop}
                    lang={lang}
                    highlight
                    removable={addedCrops.includes(crop.crop)}
                    onRemove={() => handleRemove(crop.crop)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Popular crops — full-column cards + pagination */}
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-emerald-700">
                  {t.popular}
                </p>
                <p className="text-xs text-slate-500">{t.popularSub}</p>
              </div>

              {/* Add-crop picker */}
              <div className="relative">
                <Button
                  variant="secondary"
                  onClick={() => setPickerOpen((o) => !o)}
                  disabled={addable.length === 0}
                >
                  <Plus className="h-4 w-4" />
                  {t.addAny}
                  <ChevronDown className="h-4 w-4" />
                </Button>
                {pickerOpen && addable.length > 0 ? (
                  <div className="absolute right-0 z-20 mt-2 max-h-64 w-56 overflow-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-lg">
                    {addable.map((c) => (
                      <button
                        key={c}
                        onClick={() => handleAdd(c)}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-slate-700 hover:bg-emerald-50 hover:text-emerald-800"
                      >
                        <Plus className="h-3.5 w-3.5 text-emerald-600" />
                        {c}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4">
              {pageCrops.map((crop) => (
                <CropCard
                  key={crop.crop}
                  crop={crop}
                  lang={lang}
                  open={openCrop === crop.crop}
                  onToggle={() =>
                    setOpenCrop((cur) =>
                      cur === crop.crop ? null : crop.crop,
                    )
                  }
                  onAdd={() => handleAdd(crop.crop)}
                />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 ? (
              <div className="flex items-center justify-between">
                <Button
                  variant="ghost"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={safePage === 0}
                >
                  <ChevronLeft className="h-4 w-4" />
                  {t.prev}
                </Button>
                <span className="text-sm text-slate-500">
                  {t.page} {safePage + 1} {t.of} {totalPages}
                </span>
                <Button
                  variant="ghost"
                  onClick={() =>
                    setPage((p) => Math.min(totalPages - 1, p + 1))
                  }
                  disabled={safePage >= totalPages - 1}
                >
                  {t.next}
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            ) : null}
          </div>

          <Card className="p-4 text-xs leading-5 text-slate-500">{t.note}</Card>
        </>
      )}
    </section>
  );
}
