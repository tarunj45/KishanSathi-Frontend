"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Eye,
  HandCoins,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  ShoppingBasket,
  SlidersHorizontal,
  Store,
  Tractor,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  apiBrowseListings,
  apiCreateListing,
  apiDeleteListing,
  apiGetListing,
  apiMarketplaceStats,
  apiMyListings,
  apiSetListingStatus,
  apiUpdateListing,
  type ListingCard as Listing,
  type ListingDetail,
  type ListingInput,
  type ListingSort,
  type ListingStatus,
  type ListingType,
  type MarketplaceStats,
} from "@/lib/marketplace-client";
import { getToken } from "@/lib/use-auth";
import { useLanguage } from "@/lib/use-language";
import { cn } from "@/lib/utils";

import { ListingCard } from "./listing-card";
import { ListingDetailModal } from "./listing-detail-modal";
import { ListingFormModal } from "./listing-form-modal";
import {
  categoryLabel,
  EQUIPMENT_CATEGORIES,
  marketStrings,
  PRODUCE_CATEGORIES,
} from "./meta";

type Tab = ListingType | "mine";

const PAGE_SIZE = 12;
const NEAR_OPTIONS = [10, 25, 50, 100];

interface Filters {
  search: string;
  category: string;
  state: string;
  district: string;
  minPrice: string;
  maxPrice: string;
  nearKm: number;
  sort: ListingSort;
}

const EMPTY_FILTERS: Filters = {
  search: "",
  category: "",
  state: "",
  district: "",
  minPrice: "",
  maxPrice: "",
  nearKm: 0,
  sort: "newest",
};

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

export function MarketplaceView() {
  const { lang } = useLanguage();
  const t = marketStrings[lang];

  const [tab, setTab] = useState<Tab>("sell_produce");
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const debounced = useDebounced(filters, 400);

  const [items, setItems] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [viewerHasLocation, setViewerHasLocation] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [stats, setStats] = useState<MarketplaceStats | null>(null);

  // detail modal
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ListingDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // form modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ListingDetail | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const categoryOptions = useMemo(() => {
    if (tab === "sell_produce") return [...PRODUCE_CATEGORIES, "other"];
    if (tab === "rent_equipment") return [...EQUIPMENT_CATEGORIES, "other"];
    return [...PRODUCE_CATEGORIES, ...EQUIPMENT_CATEGORIES, "other"];
  }, [tab]);

  /* ---------------- loading ---------------- */

  const loadStats = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    try {
      setStats(await apiMarketplaceStats(token));
    } catch {
      /* stats are decorative; the grid shows its own error */
    }
  }, []);

  const load = useCallback(
    async (nextPage: number) => {
      const token = getToken();
      if (!token) {
        setLoading(false);
        return;
      }
      if (nextPage === 1) setLoading(true);
      else setLoadingMore(true);
      try {
        if (tab === "mine") {
          const mine = await apiMyListings(token);
          setItems(mine);
          setTotal(mine.length);
          setHasMore(false);
          setPage(1);
        } else {
          const min = debounced.minPrice ? Number(debounced.minPrice) : undefined;
          const max = debounced.maxPrice ? Number(debounced.maxPrice) : undefined;
          const res = await apiBrowseListings(token, {
            type: tab,
            category: debounced.category || undefined,
            state: debounced.state.trim() || undefined,
            district: debounced.district.trim() || undefined,
            search: debounced.search.trim() || undefined,
            minPrice: min,
            maxPrice: max != null && min != null && max < min ? undefined : max,
            nearKm: debounced.nearKm || undefined,
            sort: debounced.sort,
            page: nextPage,
            pageSize: PAGE_SIZE,
          });
          setItems((prev) => (nextPage === 1 ? res.items : [...prev, ...res.items]));
          setTotal(res.total);
          setHasMore(res.hasMore);
          setPage(nextPage);
          setViewerHasLocation(res.viewerHasLocation);
        }
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : t.loadError);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [tab, debounced, t.loadError],
  );

  useEffect(() => {
    void load(1);
  }, [load]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const refreshAll = async () => {
    await Promise.all([load(1), loadStats()]);
  };

  /* ---------------- detail ---------------- */

  const openDetail = async (id: string) => {
    const token = getToken();
    if (!token) return;
    setDetailId(id);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const d = await apiGetListing(token, id);
      setDetail(d);
      // Reflect the new view count in the grid without a reload.
      setItems((prev) => prev.map((x) => (x.id === id ? { ...x, views: d.views } : x)));
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetail = useCallback(() => {
    setDetailId(null);
    setDetail(null);
  }, []);

  const changeStatus = async (l: ListingDetail, status: ListingStatus) => {
    const token = getToken();
    if (!token) return;
    setBusy(true);
    try {
      const d = await apiSetListingStatus(token, l.id, status);
      setDetail(d);
      await refreshAll();
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (l: ListingDetail) => {
    if (typeof window !== "undefined" && !window.confirm(t.deleteConfirm)) return;
    const token = getToken();
    if (!token) return;
    setBusy(true);
    try {
      await apiDeleteListing(token, l.id);
      closeDetail();
      await refreshAll();
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setBusy(false);
    }
  };

  /* ---------------- form ---------------- */

  const openCreate = () => {
    setEditing(null);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (l: ListingDetail) => {
    closeDetail();
    setEditing(l);
    setFormError(null);
    setFormOpen(true);
  };

  const closeForm = useCallback(() => {
    setFormOpen(false);
    setEditing(null);
  }, []);

  const submitForm = async (input: ListingInput) => {
    const token = getToken();
    if (!token) return;
    setSaving(true);
    setFormError(null);
    try {
      if (editing) await apiUpdateListing(token, editing.id, input);
      else await apiCreateListing(token, input);
      closeForm();
      if (!editing) setTab("mine");
      await refreshAll();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- render ---------------- */

  const setF = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((f) => ({ ...f, [key]: value }));

  const filtersActive =
    filters.category ||
    filters.state ||
    filters.district ||
    filters.minPrice ||
    filters.maxPrice ||
    filters.nearKm ||
    filters.search;

  const tabs: { key: Tab; label: string; icon: typeof Store }[] = [
    { key: "sell_produce", label: t.tabSell, icon: ShoppingBasket },
    { key: "rent_equipment", label: t.tabRent, icon: Tractor },
    { key: "buy_request", label: t.tabBuy, icon: HandCoins },
    { key: "mine", label: t.tabMine, icon: Store },
  ];

  const countFor = (key: Tab): number | null => {
    if (!stats) return null;
    if (key === "mine") return stats.myTotal;
    return stats.byType.find((b) => b.key === key)?.count ?? 0;
  };

  const inputCls =
    "w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

  return (
    <section className="mx-auto flex w-full max-w-[1400px] flex-col gap-6">
      {/* header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white">
            <Store className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{t.title}</h1>
            <p className="text-sm text-slate-500">{t.subtitle}</p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Button onClick={openCreate} disabled={stats?.postsLeftToday === 0}>
            <Plus className="h-4 w-4" />
            {t.newListing}
          </Button>
          {stats ? (
            <span className="text-xs text-slate-500">
              {t.postsLeft
                .replace("{n}", String(stats.postsLeftToday))
                .replace("{m}", String(stats.dailyLimit))}
            </span>
          ) : null}
        </div>
      </header>

      {/* stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MiniStat icon={<Store className="h-5 w-5" />} label={t.activeListings} value={stats?.totalActive ?? "—"} tone="emerald" />
        <MiniStat
          icon={<MapPin className="h-5 w-5" />}
          label={t.nearbyListings}
          value={stats?.nearbyActive ?? "—"}
          tone="sky"
        />
        <MiniStat icon={<ShoppingBasket className="h-5 w-5" />} label={t.myActive} value={stats?.myActive ?? "—"} tone="amber" />
        <MiniStat icon={<Eye className="h-5 w-5" />} label={t.myViews} value={stats?.myViews ?? "—"} tone="violet" />
      </div>

      {/* tabs */}
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {tabs.map(({ key, label, icon: Icon }) => {
          const count = countFor(key);
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTab(key);
                setFilters((f) => ({ ...f, category: "" }));
              }}
              aria-pressed={tab === key}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition",
                tab === key
                  ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300",
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
              {count != null ? (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px]",
                    tab === key ? "bg-white/20" : "bg-slate-100 text-slate-600",
                  )}
                >
                  {count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* search + filters */}
      {tab !== "mine" ? (
        <Card className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={filters.search}
                onChange={(e) => setF("search", e.target.value)}
                placeholder={t.searchPlaceholder}
                maxLength={80}
                className={cn(inputCls, "py-2.5 pl-9")}
              />
            </div>
            <select
              value={filters.sort}
              onChange={(e) => setF("sort", e.target.value as ListingSort)}
              className={cn(inputCls, "sm:w-52")}
              aria-label={t.sort}
            >
              <option value="newest">{t.sortNewest}</option>
              <option value="price_asc">{t.sortPriceAsc}</option>
              <option value="price_desc">{t.sortPriceDesc}</option>
              <option value="nearest" disabled={!viewerHasLocation}>
                {t.sortNearest}
              </option>
            </select>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowFilters((s) => !s)}
              className="py-2"
            >
              <SlidersHorizontal className="h-4 w-4" />
              {t.filters}
            </Button>
          </div>

          {showFilters ? (
            <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
              <select
                value={filters.category}
                onChange={(e) => setF("category", e.target.value)}
                className={inputCls}
                aria-label={t.allCategories}
              >
                <option value="">{t.allCategories}</option>
                {categoryOptions.map((c) => (
                  <option key={c} value={c}>
                    {categoryLabel(c, lang)}
                  </option>
                ))}
              </select>
              <input
                value={filters.state}
                onChange={(e) => setF("state", e.target.value)}
                placeholder={t.state}
                className={inputCls}
              />
              <input
                value={filters.district}
                onChange={(e) => setF("district", e.target.value)}
                placeholder={t.district}
                className={inputCls}
              />
              <input
                inputMode="numeric"
                value={filters.minPrice}
                onChange={(e) => setF("minPrice", e.target.value.replace(/\D/g, ""))}
                placeholder={t.minPrice}
                className={inputCls}
              />
              <input
                inputMode="numeric"
                value={filters.maxPrice}
                onChange={(e) => setF("maxPrice", e.target.value.replace(/\D/g, ""))}
                placeholder={t.maxPrice}
                className={inputCls}
              />
              <select
                value={filters.nearKm}
                onChange={(e) => setF("nearKm", Number(e.target.value))}
                className={inputCls}
                aria-label={t.nearMe}
                disabled={!viewerHasLocation}
              >
                <option value={0}>{t.anyDistance}</option>
                {NEAR_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {t.within.replace("{n}", String(n))}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {filtersActive ? (
            <button
              type="button"
              onClick={() => setFilters({ ...EMPTY_FILTERS, sort: filters.sort })}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
            >
              <X className="h-3.5 w-3.5" />
              {t.clearFilters}
            </button>
          ) : null}
          {!viewerHasLocation ? (
            <p className="mt-3 text-xs text-sky-700">{t.noLocation}</p>
          ) : null}
        </Card>
      ) : null}

      {/* grid */}
      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        </div>
      ) : error ? (
        <Card className="p-8 text-center">
          <p className="text-sm font-medium text-rose-700">{error}</p>
          <Button className="mt-4" onClick={() => void refreshAll()}>
            <RefreshCw className="h-4 w-4" />
            {t.retry}
          </Button>
        </Card>
      ) : items.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 p-10 text-center">
          <ShoppingBasket className="h-10 w-10 text-emerald-500" />
          <p className="max-w-md text-sm text-slate-500">
            {tab === "mine" ? t.emptyMine : t.emptyBrowse}
          </p>
          <Button onClick={openCreate} disabled={stats?.postsLeftToday === 0}>
            <Plus className="h-4 w-4" />
            {t.newListing}
          </Button>
        </Card>
      ) : (
        <>
          <p className="-mb-2 text-xs text-slate-500">
            {t.showing.replace("{n}", String(items.length)).replace("{m}", String(total))}
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((l) => (
              <ListingCard key={l.id} listing={l} lang={lang} t={t} onOpen={(id) => void openDetail(id)} />
            ))}
          </div>
          {hasMore ? (
            <div className="flex justify-center">
              <Button variant="secondary" onClick={() => void load(page + 1)} disabled={loadingMore}>
                {loadingMore ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {t.loadMore}
              </Button>
            </div>
          ) : null}
        </>
      )}

      {detailId ? (
        <ListingDetailModal
          listing={detail}
          loading={detailLoading}
          error={detailError}
          busy={busy}
          lang={lang}
          t={t}
          onClose={closeDetail}
          onEdit={openEdit}
          onStatus={(l, s) => void changeStatus(l, s)}
          onDelete={(l) => void remove(l)}
        />
      ) : null}

      {formOpen ? (
        <ListingFormModal
          initial={editing}
          defaultType={tab === "mine" ? "sell_produce" : tab}
          saving={saving}
          error={formError}
          lang={lang}
          t={t}
          onClose={closeForm}
          onSubmit={(input) => void submitForm(input)}
        />
      ) : null}
    </section>
  );
}

const TONES: Record<string, string> = {
  emerald: "bg-emerald-50 text-emerald-700",
  sky: "bg-sky-50 text-sky-700",
  amber: "bg-amber-50 text-amber-700",
  violet: "bg-violet-50 text-violet-700",
};

function MiniStat({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  tone: keyof typeof TONES;
}) {
  return (
    <Card className="flex items-center gap-3 p-4">
      <span className={cn("inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl", TONES[tone])}>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-slate-500">{label}</p>
        <p className="text-xl font-bold text-slate-900">{value}</p>
      </div>
    </Card>
  );
}
