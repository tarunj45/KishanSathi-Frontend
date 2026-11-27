"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ChevronRight,
  Droplets,
  Landmark,
  Loader2,
  MapPin,
  Plus,
  RotateCcw,
  Ruler,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sprout,
} from "lucide-react";

import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  apiCheckEligibility,
  apiCreateApplication,
  apiDeleteApplication,
  apiGetApplicationSummary,
  apiGetSchemeCategories,
  apiListApplications,
  apiUpdateApplication,
  type ApplicationInput,
  type ApplicationSummary,
  type EligibilityOverrides,
  type EligibilityResult,
  type EligibilityStatus,
  type SchemeApplication,
  type SchemeCategory,
  type SchemeEligibility,
} from "@/lib/schemes-client";
import { getToken } from "@/lib/use-auth";
import { useLanguage, type Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

import { ApplicationTracker } from "./application-tracker";
import { SchemeDetailDrawer } from "./scheme-detail-drawer";
import {
  APPLICATION_STYLES,
  CATEGORY_ICONS,
  ELIGIBILITY_STYLES,
  categoryLabel,
  schemeStrings,
  type SchemeStrings,
} from "./scheme-strings";

const DETAILS_KEY = "ks-scheme-details";

function loadOverrides(): EligibilityOverrides {
  try {
    const raw = window.localStorage.getItem(DETAILS_KEY);
    return raw ? (JSON.parse(raw) as EligibilityOverrides) : {};
  } catch {
    return {};
  }
}

function saveOverrides(o: EligibilityOverrides) {
  try {
    window.localStorage.setItem(DETAILS_KEY, JSON.stringify(o));
  } catch {
    /* ignore — details just won't be remembered */
  }
}

export function GovernmentSchemes() {
  const { lang } = useLanguage();
  const t = schemeStrings[lang];

  const [result, setResult] = useState<EligibilityResult | null>(null);
  const [categories, setCategories] = useState<SchemeCategory[]>([]);
  const [applications, setApplications] = useState<SchemeApplication[]>([]);
  const [appSummary, setAppSummary] = useState<ApplicationSummary | null>(null);
  const [overrides, setOverrides] = useState<EligibilityOverrides>({});
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [trackingKey, setTrackingKey] = useState<string | null>(null);

  const loadTracker = useCallback(async (token: string) => {
    const [apps, sum] = await Promise.all([
      apiListApplications(token),
      apiGetApplicationSummary(token),
    ]);
    setApplications(apps);
    setAppSummary(sum);
  }, []);

  const runEligibility = useCallback(
    async (o: EligibilityOverrides) => {
      const token = getToken();
      if (!token) return;
      const r = await apiCheckEligibility(token, o);
      setResult(r);
    },
    [],
  );

  const refreshAll = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    const o = loadOverrides();
    setOverrides(o);
    try {
      await Promise.all([
        runEligibility(o),
        loadTracker(token),
        apiGetSchemeCategories(token).then(setCategories),
      ]);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.loadError);
    } finally {
      setLoading(false);
    }
  }, [loadTracker, runEligibility, t.loadError]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const applyDetails = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setChecking(true);
    saveOverrides(overrides);
    try {
      await runEligibility(overrides);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.loadError);
    } finally {
      setChecking(false);
    }
  };

  const clearDetails = async () => {
    setOverrides({});
    saveOverrides({});
    setChecking(true);
    try {
      await runEligibility({});
    } catch (e) {
      setError(e instanceof Error ? e.message : t.loadError);
    } finally {
      setChecking(false);
    }
  };

  /** Re-fetch tracker + eligibility (which carries tracked status per card). */
  const syncAfterTrackerChange = async () => {
    const token = getToken();
    if (!token) return;
    await Promise.all([loadTracker(token), runEligibility(overrides)]);
  };

  const track = async (key: string) => {
    const token = getToken();
    if (!token) return;
    setTrackingKey(key);
    try {
      await apiCreateApplication(token, key, { status: "saved" });
      await syncAfterTrackerChange();
    } catch (e) {
      setError(e instanceof Error ? e.message : t.loadError);
    } finally {
      setTrackingKey(null);
    }
  };

  const updateApp = async (id: string, input: ApplicationInput) => {
    const token = getToken();
    if (!token) return;
    await apiUpdateApplication(token, id, input);
    await syncAfterTrackerChange();
  };

  const deleteApp = async (id: string) => {
    const token = getToken();
    if (!token) return;
    await apiDeleteApplication(token, id);
    await syncAfterTrackerChange();
  };

  const filtered = useMemo(() => {
    const list = result?.results ?? [];
    const q = query.trim().toLowerCase();
    return list.filter((e) => {
      if (category && e.scheme.category !== category) return false;
      if (!q) return true;
      const hay = [
        e.scheme.key,
        e.scheme.nameEn,
        e.scheme.nameHi,
        e.scheme.shortBenefitEn,
        e.scheme.shortBenefitHi,
        e.scheme.ministry,
        categoryLabel(e.scheme.category, "en"),
        categoryLabel(e.scheme.category, "hi"),
      ]
        .join(" ")
        .toLowerCase();
      return q.split(/\s+/).every((term) => hay.includes(term));
    });
  }, [result, query, category]);

  const selectedElig = useMemo(
    () => result?.results.find((e) => e.scheme.key === selected) ?? null,
    [result, selected],
  );

  const closeDrawer = useCallback(() => setSelected(null), []);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-[1400px] flex-col gap-7">
      {/* ---------------- Header ---------------- */}
      <header className="flex items-center gap-3">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white">
          <Landmark className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{t.title}</h1>
          <p className="text-sm text-slate-500">{t.subtitle}</p>
        </div>
      </header>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void refreshAll();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 shadow-sm hover:bg-rose-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.retry}
          </button>
        </div>
      ) : null}

      {result ? (
        <EligibilityHero
          result={result}
          t={t}
          onToggleDetails={() => setShowDetails((v) => !v)}
        />
      ) : null}

      {/* ---------------- Extra details form ---------------- */}
      {showDetails ? (
        <DetailsForm
          t={t}
          overrides={overrides}
          setOverrides={setOverrides}
          checking={checking}
          onSubmit={applyDetails}
          onClear={clearDetails}
        />
      ) : null}

      {/* ---------------- Search + chips ---------------- */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          />
        </div>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <Chip active={category === null} onClick={() => setCategory(null)}>
            {t.all} · {result?.results.length ?? 0}
          </Chip>
          {categories.map((c) => {
            const Icon = CATEGORY_ICONS[c.key] ?? Sparkles;
            return (
              <Chip
                key={c.key}
                active={category === c.key}
                onClick={() => setCategory(category === c.key ? null : c.key)}
              >
                <Icon className="h-3.5 w-3.5" />
                {lang === "hi" ? c.hi : c.en} · {c.count}
              </Chip>
            );
          })}
        </div>
        <p className="text-xs text-slate-500">{t.sortedHint}</p>
      </div>

      {/* ---------------- Scheme cards ---------------- */}
      {filtered.length === 0 ? (
        <Card className="px-6 py-12 text-center text-sm text-slate-500">{t.noResults}</Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((e) => (
            <SchemeCard
              key={e.scheme.key}
              e={e}
              t={t}
              lang={lang}
              tracking={trackingKey === e.scheme.key}
              onOpen={() => setSelected(e.scheme.key)}
              onTrack={() => void track(e.scheme.key)}
            />
          ))}
        </div>
      )}

      <p className="flex items-start gap-2 text-xs text-slate-500">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
        {t.disclaimer}
      </p>

      {/* ---------------- My applications ---------------- */}
      <ApplicationTracker
        applications={applications}
        summary={appSummary}
        lang={lang}
        onUpdate={updateApp}
        onDelete={deleteApp}
        onOpen={(key) => setSelected(key)}
      />

      {selected ? (
        <SchemeDetailDrawer
          schemeKey={selected}
          eligibility={selectedElig}
          lang={lang}
          onClose={closeDrawer}
          onTrack={track}
        />
      ) : null}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Sub-components                                                      */
/* ------------------------------------------------------------------ */

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold transition",
        active
          ? "border-emerald-600 bg-emerald-600 text-white"
          : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-800",
      )}
    >
      {children}
    </button>
  );
}

function EligibilityHero({
  result,
  t,
  onToggleDetails,
}: {
  result: EligibilityResult;
  t: SchemeStrings;
  onToggleDetails: () => void;
}) {
  const p = result.profile;
  const order: EligibilityStatus[] = ["eligible", "likely", "need_info", "not_eligible"];
  const total = Math.max(1, result.results.length);
  const incomplete = result.missingProfileFields.length > 0;

  return (
    <Card className="overflow-hidden">
      <div className="bg-gradient-to-br from-emerald-600 to-emerald-800 px-5 py-6 text-white sm:px-7">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100">
          {t.heroBasedOn}
        </p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">
          {result.qualifying > 0 ? t.heroQualify(result.qualifying) : t.heroNone}
        </h2>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <ProfilePill icon={<MapPin className="h-3.5 w-3.5" />}>
            {p.state ? [p.district, p.state].filter(Boolean).join(", ") : t.noState}
          </ProfilePill>
          <ProfilePill icon={<Ruler className="h-3.5 w-3.5" />}>
            {p.landSizeAcres !== null ? `${p.landSizeAcres} ${t.acres}` : "—"}
          </ProfilePill>
          <ProfilePill icon={<Sprout className="h-3.5 w-3.5" />}>
            {p.crops.length ? p.crops.join(", ") : t.noCrops}
          </ProfilePill>
          <ProfilePill icon={<Droplets className="h-3.5 w-3.5" />}>
            {p.irrigationSource ?? t.noIrrigation}
          </ProfilePill>
        </div>
      </div>

      <div className="space-y-4 px-5 py-5 sm:px-7">
        {/* Stacked distribution bar */}
        <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
          {order.map((s) =>
            result.counts[s] ? (
              <div
                key={s}
                className={ELIGIBILITY_STYLES[s].bar}
                style={{ width: `${(result.counts[s] / total) * 100}%` }}
              />
            ) : null,
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {order.map((s) => (
            <div key={s} className="flex items-center gap-2">
              <span className={cn("h-2.5 w-2.5 rounded-full", ELIGIBILITY_STYLES[s].dot)} />
              <span className="text-sm text-slate-600">
                <span className="font-bold text-slate-900">{result.counts[s]}</span> {t[s]}
              </span>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="secondary" onClick={onToggleDetails} className="py-2.5">
            <SlidersHorizontal className="h-4 w-4" />
            {t.detailsTitle}
          </Button>
          {incomplete ? (
            <Link
              href="/onboarding?next=/government-schemes"
              className={buttonStyles("ghost", "py-2.5 text-emerald-700")}
            >
              {t.completeProfile}
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : null}
        </div>
        {incomplete ? (
          <p className="text-xs text-amber-700">{t.heroNoProfile}</p>
        ) : null}
      </div>
    </Card>
  );
}

function ProfilePill({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full bg-white/15 px-3 py-1 font-medium text-white ring-1 ring-white/20">
      {icon}
      <span className="truncate">{children}</span>
    </span>
  );
}

type TriState = boolean | null | undefined;

function YesNo({
  label,
  value,
  onChange,
  t,
}: {
  label: string;
  value: TriState;
  onChange: (v: boolean | null) => void;
  t: SchemeStrings;
}) {
  const opts: { v: boolean | null; l: string }[] = [
    { v: true, l: t.yes },
    { v: false, l: t.no },
    { v: null, l: t.notSure },
  ];
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-medium text-slate-700">{label}</legend>
      <div className="flex gap-1.5">
        {opts.map((o) => {
          const active = (value ?? null) === o.v;
          return (
            <button
              key={String(o.v)}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(o.v)}
              className={cn(
                "flex-1 rounded-xl border px-2 py-2 text-xs font-semibold transition",
                active
                  ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300",
              )}
            >
              {o.l}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function DetailsForm({
  t,
  overrides,
  setOverrides,
  checking,
  onSubmit,
  onClear,
}: {
  t: SchemeStrings;
  overrides: EligibilityOverrides;
  setOverrides: React.Dispatch<React.SetStateAction<EligibilityOverrides>>;
  checking: boolean;
  onSubmit: (ev: React.FormEvent) => void;
  onClear: () => void;
}) {
  const set = <K extends keyof EligibilityOverrides>(k: K, v: EligibilityOverrides[K]) =>
    setOverrides((o) => ({ ...o, [k]: v }));
  const selectCls =
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100";

  return (
    <Card className="p-5 sm:p-7">
      <h2 className="text-lg font-bold text-slate-900">{t.detailsTitle}</h2>
      <p className="mt-0.5 text-sm text-slate-500">{t.detailsHint}</p>
      <form onSubmit={onSubmit} className="mt-5 space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">{t.age}</span>
            <input
              inputMode="numeric"
              value={overrides.age ?? ""}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(0, 3);
                set("age", v ? Number(v) : null);
              }}
              placeholder={t.agePlaceholder}
              className={selectCls}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">{t.gender}</span>
            <select
              value={overrides.gender ?? ""}
              onChange={(e) =>
                set("gender", (e.target.value || null) as EligibilityOverrides["gender"])
              }
              className={selectCls}
            >
              <option value="">—</option>
              <option value="male">{t.male}</option>
              <option value="female">{t.female}</option>
              <option value="other">{t.other}</option>
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">{t.socialCategory}</span>
            <select
              value={overrides.socialCategory ?? ""}
              onChange={(e) =>
                set(
                  "socialCategory",
                  (e.target.value || null) as EligibilityOverrides["socialCategory"],
                )
              }
              className={selectCls}
            >
              <option value="">—</option>
              <option value="general">{t.general}</option>
              <option value="obc">{t.obc}</option>
              <option value="sc">{t.sc}</option>
              <option value="st">{t.st}</option>
            </select>
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <YesNo t={t} label={t.ownsLand} value={overrides.ownsLand} onChange={(v) => set("ownsLand", v)} />
          <YesNo t={t} label={t.incomeTaxpayer} value={overrides.incomeTaxpayer} onChange={(v) => set("incomeTaxpayer", v)} />
          <YesNo t={t} label={t.govtEmployee} value={overrides.govtEmployee} onChange={(v) => set("govtEmployee", v)} />
          <YesNo t={t} label={t.otherPension} value={overrides.otherPension} onChange={(v) => set("otherPension", v)} />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClear} disabled={checking}>
            <RotateCcw className="h-4 w-4" />
            {t.reset}
          </Button>
          <Button type="submit" disabled={checking}>
            {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {checking ? t.checking : t.check}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function SchemeCard({
  e,
  t,
  lang,
  tracking,
  onOpen,
  onTrack,
}: {
  e: SchemeEligibility;
  t: SchemeStrings;
  lang: Lang;
  tracking: boolean;
  onOpen: () => void;
  onTrack: () => void;
}) {
  const s = e.scheme;
  const Icon = CATEGORY_ICONS[s.category] ?? Sparkles;
  const style = ELIGIBILITY_STYLES[e.status];
  const topReason =
    e.checks.find((c) => c.outcome === "fail") ??
    e.checks.find((c) => c.outcome === "unknown") ??
    e.checks.find((c) => c.outcome === "info") ??
    e.checks.find((c) => c.outcome === "caution");

  return (
    <Card
      className={cn(
        "flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(15,23,42,0.08)]",
        e.status === "not_eligible" && "opacity-80",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <Icon className="h-5 w-5" />
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
            style.badge,
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
          {t[e.status]}
        </span>
      </div>

      <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-emerald-700">
        {categoryLabel(s.category, lang)}
        {s.stateImplemented ? (
          <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-slate-500">
            {t.stateRun}
          </span>
        ) : null}
      </p>
      <h3 className="mt-1 text-base font-bold leading-snug text-slate-900">
        {lang === "hi" ? s.nameHi : s.nameEn}
      </h3>
      <p className="mt-2 text-sm text-slate-600">
        {lang === "hi" ? s.shortBenefitHi : s.shortBenefitEn}
      </p>

      {/* Match meter */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            {e.score}% {t.match}
          </span>
          {e.missingInfo.length ? (
            <span className="text-amber-700">
              {t.needs}: {e.missingInfo.map((m) => t.missingLabels[m] ?? m).join(", ")}
            </span>
          ) : null}
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className={cn("h-full rounded-full", style.bar)} style={{ width: `${e.score}%` }} />
        </div>
      </div>

      {topReason ? (
        <p className="mt-3 line-clamp-2 text-xs text-slate-500">
          {lang === "hi" ? topReason.reasonHi : topReason.reasonEn}
        </p>
      ) : null}

      <div className="mt-auto flex items-center gap-2 pt-4">
        <Button type="button" variant="secondary" className="flex-1 px-3 py-2.5" onClick={onOpen}>
          {t.viewDetails}
        </Button>
        {e.applicationStatus ? (
          <span
            className={cn(
              "inline-flex items-center justify-center rounded-2xl border px-3 py-2.5 text-xs font-semibold",
              APPLICATION_STYLES[e.applicationStatus],
            )}
          >
            {t.statusLabels[e.applicationStatus]}
          </span>
        ) : (
          <Button
            type="button"
            className="px-3 py-2.5"
            onClick={onTrack}
            disabled={tracking}
            aria-label={t.track}
          >
            {tracking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {t.track}
          </Button>
        )}
      </div>
    </Card>
  );
}
