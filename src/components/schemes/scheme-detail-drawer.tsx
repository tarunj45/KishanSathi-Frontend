"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CircleHelp,
  ExternalLink,
  Info,
  Loader2,
  Phone,
  Square,
  SquareCheckBig,
  X,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  apiGetScheme,
  type SchemeDetail,
  type SchemeEligibility,
} from "@/lib/schemes-client";
import { getToken } from "@/lib/use-auth";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

import {
  APPLICATION_STYLES,
  CATEGORY_ICONS,
  ELIGIBILITY_STYLES,
  categoryLabel,
  schemeStrings,
} from "./scheme-strings";

const DOCS_KEY = (key: string) => `ks-scheme-docs-${key}`;

function readDocs(key: string): number[] {
  try {
    const raw = window.localStorage.getItem(DOCS_KEY(key));
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === "number") : [];
  } catch {
    return [];
  }
}

function writeDocs(key: string, ticked: number[]) {
  try {
    window.localStorage.setItem(DOCS_KEY(key), JSON.stringify(ticked));
  } catch {
    /* storage unavailable — checklist simply won't persist */
  }
}

const OUTCOME_ICON = {
  pass: { icon: CheckCircle2, cls: "text-emerald-600" },
  fail: { icon: XCircle, cls: "text-rose-500" },
  unknown: { icon: CircleHelp, cls: "text-amber-500" },
  caution: { icon: AlertTriangle, cls: "text-sky-500" },
  info: { icon: Info, cls: "text-violet-500" },
} as const;

interface Props {
  schemeKey: string;
  eligibility: SchemeEligibility | null;
  lang: Lang;
  onClose: () => void;
  onTrack: (key: string) => Promise<void>;
}

export function SchemeDetailDrawer({
  schemeKey,
  eligibility,
  lang,
  onClose,
  onTrack,
}: Props) {
  const t = schemeStrings[lang];
  const [detail, setDetail] = useState<SchemeDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ticked, setTicked] = useState<number[]>([]);
  const [tracking, setTracking] = useState(false);

  useEffect(() => {
    let alive = true;
    setDetail(null);
    setError(null);
    setTicked(readDocs(schemeKey));
    apiGetScheme(getToken(), schemeKey)
      .then((d) => alive && setDetail(d))
      .catch((e: unknown) =>
        alive && setError(e instanceof Error ? e.message : t.loadError),
      );
    return () => {
      alive = false;
    };
  }, [schemeKey, t.loadError]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const toggleDoc = (i: number) => {
    setTicked((cur) => {
      const next = cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i];
      writeDocs(schemeKey, next);
      return next;
    });
  };

  const handleTrack = async () => {
    setTracking(true);
    try {
      await onTrack(schemeKey);
    } finally {
      setTracking(false);
    }
  };

  const name = detail ? (lang === "hi" ? detail.nameHi : detail.nameEn) : "";
  const Icon = CATEGORY_ICONS[detail?.category ?? ""] ?? Info;
  const docs = detail ? (lang === "hi" ? detail.documentsHi : detail.documentsEn) : [];
  const appStatus = eligibility?.applicationStatus ?? null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={name || t.loadingDetail}
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl sm:rounded-l-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-7">
          <div className="flex min-w-0 items-start gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                {detail ? categoryLabel(detail.category, lang) : " "}
              </p>
              <h2 className="text-lg font-bold leading-snug text-slate-900 sm:text-xl">
                {name || t.loadingDetail}
              </h2>
              {eligibility ? (
                <span
                  className={cn(
                    "mt-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                    ELIGIBILITY_STYLES[eligibility.status].badge,
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      ELIGIBILITY_STYLES[eligibility.status].dot,
                    )}
                  />
                  {t[eligibility.status]} · {eligibility.score}% {t.match}
                </span>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label={t.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-7 overflow-y-auto px-5 py-6 sm:px-7">
          {error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {error}
            </div>
          ) : null}

          {!detail && !error ? (
            <div className="flex min-h-[40vh] items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
            </div>
          ) : null}

          {detail ? (
            <>
              <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900">
                {lang === "hi" ? detail.shortBenefitHi : detail.shortBenefitEn}
              </p>

              {eligibility && eligibility.checks.length ? (
                <section>
                  <h3 className="mb-3 text-sm font-bold text-slate-900">
                    {t.whyStatus}
                  </h3>
                  <ul className="space-y-2">
                    {eligibility.checks.map((c, i) => {
                      const meta = OUTCOME_ICON[c.outcome] ?? OUTCOME_ICON.info;
                      const CIcon = meta.icon;
                      return (
                        <li key={`${c.rule}-${i}`} className="flex gap-2.5 text-sm text-slate-700">
                          <CIcon className={cn("mt-0.5 h-4 w-4 shrink-0", meta.cls)} />
                          <span>{lang === "hi" ? c.reasonHi : c.reasonEn}</span>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ) : null}

              <section>
                <h3 className="mb-3 text-sm font-bold text-slate-900">{t.benefits}</h3>
                <ul className="space-y-2">
                  {(lang === "hi" ? detail.benefitsHi : detail.benefitsEn).map((b) => (
                    <li key={b} className="flex gap-2.5 text-sm text-slate-700">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                      {b}
                    </li>
                  ))}
                </ul>
              </section>

              <section>
                <h3 className="mb-3 text-sm font-bold text-slate-900">{t.whoCanApply}</h3>
                <ul className="space-y-2">
                  {(lang === "hi" ? detail.eligibilityHi : detail.eligibilityEn).map((b) => (
                    <li key={b} className="flex gap-2.5 text-sm text-slate-700">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      {b}
                    </li>
                  ))}
                </ul>
              </section>

              <section>
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">{t.documents}</h3>
                  <span className="text-xs font-semibold text-emerald-700">
                    {ticked.filter((i) => i < docs.length).length}/{docs.length} {t.ready}
                  </span>
                </div>
                <p className="mb-3 text-xs text-slate-500">{t.documentsHint}</p>
                <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{
                      width: `${docs.length ? (ticked.filter((i) => i < docs.length).length / docs.length) * 100 : 0}%`,
                    }}
                  />
                </div>
                <ul className="space-y-1.5">
                  {docs.map((d, i) => {
                    const on = ticked.includes(i);
                    return (
                      <li key={d}>
                        <button
                          type="button"
                          onClick={() => toggleDoc(i)}
                          aria-pressed={on}
                          className={cn(
                            "flex w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm transition",
                            on
                              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                              : "border-slate-200 bg-white text-slate-700 hover:border-emerald-200",
                          )}
                        >
                          {on ? (
                            <SquareCheckBig className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                          ) : (
                            <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                          )}
                          <span className={cn(on && "line-through decoration-emerald-400")}>{d}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section>
                <h3 className="mb-3 text-sm font-bold text-slate-900">{t.howToApply}</h3>
                <ol className="space-y-3">
                  {(lang === "hi" ? detail.stepsHi : detail.stepsEn).map((s, i) => (
                    <li key={s} className="flex gap-3 text-sm text-slate-700">
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                        {i + 1}
                      </span>
                      <span className="pt-0.5">{s}</span>
                    </li>
                  ))}
                </ol>
              </section>

              <section className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-slate-500">{t.ministry}</p>
                  <p className="font-semibold text-slate-800">{detail.ministry}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">{t.helpline}</p>
                  <p className="flex items-center gap-1.5 font-semibold text-slate-800">
                    <Phone className="h-3.5 w-3.5 text-emerald-600" />
                    {detail.helpline}
                  </p>
                </div>
                {detail.launched ? (
                  <div>
                    <p className="text-xs font-medium text-slate-500">{t.launched}</p>
                    <p className="font-semibold text-slate-800">{detail.launched}</p>
                  </div>
                ) : null}
              </section>

              <p className="flex gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                {lang === "hi" ? detail.disclaimerHi : detail.disclaimerEn}
              </p>
            </>
          ) : null}
        </div>

        {/* Footer actions */}
        {detail ? (
          <div className="flex flex-col gap-2 border-t border-slate-100 px-5 py-4 sm:flex-row sm:px-7">
            <a
              href={detail.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-white px-5 py-3 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50"
            >
              <ExternalLink className="h-4 w-4" />
              {t.officialSite}
            </a>
            {appStatus ? (
              <span
                className={cn(
                  "inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border px-5 py-3 text-sm font-semibold",
                  APPLICATION_STYLES[appStatus],
                )}
              >
                <CheckCircle2 className="h-4 w-4" />
                {t.alreadyTracking} · {t.statusLabels[appStatus]}
              </span>
            ) : (
              <Button
                type="button"
                className="flex-1"
                onClick={handleTrack}
                disabled={tracking}
              >
                {tracking ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {t.startTracking}
              </Button>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
