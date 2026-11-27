"use client";

import { useState } from "react";
import {
  BellRing,
  CalendarClock,
  Check,
  ClipboardList,
  ExternalLink,
  Hash,
  IndianRupee,
  Loader2,
  Pencil,
  Trash2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  APPLICATION_STATUSES,
  type ApplicationInput,
  type ApplicationStatus,
  type ApplicationSummary,
  type SchemeApplication,
} from "@/lib/schemes-client";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

import {
  APPLICATION_STYLES,
  formatDate,
  rupees,
  schemeStrings,
} from "./scheme-strings";

/** Happy-path order used for the progress stepper. */
const FLOW: ApplicationStatus[] = [
  "saved",
  "applied",
  "under_review",
  "approved",
  "received",
];

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100";

interface Props {
  applications: SchemeApplication[];
  summary: ApplicationSummary | null;
  lang: Lang;
  onUpdate: (id: string, input: ApplicationInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onOpen: (schemeKey: string) => void;
}

export function ApplicationTracker({
  applications,
  summary,
  lang,
  onUpdate,
  onDelete,
  onOpen,
}: Props) {
  const t = schemeStrings[lang];

  return (
    <Card className="p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <ClipboardList className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t.myApplications}</h2>
            <p className="text-sm text-slate-500">{t.myApplicationsHint}</p>
          </div>
        </div>
      </div>

      {summary && summary.total > 0 ? (
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MiniStat label={t.totalTracked} value={String(summary.total)} />
          <MiniStat label={t.active} value={String(summary.active)} />
          <MiniStat label={t.received} value={rupees(summary.totalReceived)} tone="emerald" />
          <MiniStat
            label={t.followUps}
            value={String(summary.upcomingFollowUps.length)}
            sub={
              summary.overdueFollowUps
                ? `${summary.overdueFollowUps} ${t.overdue}`
                : undefined
            }
            tone={summary.overdueFollowUps ? "rose" : "slate"}
          />
        </div>
      ) : null}

      {summary && summary.upcomingFollowUps.length ? (
        <ul className="mt-4 flex flex-wrap gap-2">
          {summary.upcomingFollowUps.map((f) => (
            <li
              key={f.applicationId}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium",
                f.overdue
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-amber-200 bg-amber-50 text-amber-800",
              )}
            >
              <BellRing className="h-3.5 w-3.5" />
              {lang === "hi" ? f.schemeNameHi : f.schemeNameEn} ·{" "}
              {formatDate(f.date, lang)}
            </li>
          ))}
        </ul>
      ) : null}

      {applications.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center text-sm text-slate-500">
          {t.noApplications}
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {applications.map((a) => (
            <ApplicationCard
              key={a.id}
              app={a}
              lang={lang}
              onUpdate={onUpdate}
              onDelete={onDelete}
              onOpen={onOpen}
            />
          ))}
        </ul>
      )}
    </Card>
  );
}

function MiniStat({
  label,
  value,
  sub,
  tone = "slate",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "slate" | "emerald" | "rose";
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border px-4 py-3",
        tone === "emerald" && "border-emerald-200 bg-emerald-50",
        tone === "rose" && "border-rose-200 bg-rose-50",
        tone === "slate" && "border-slate-200 bg-slate-50",
      )}
    >
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-0.5 text-xl font-bold text-slate-900">{value}</p>
      {sub ? <p className="text-xs font-semibold text-rose-600">{sub}</p> : null}
    </div>
  );
}

interface FormState {
  status: ApplicationStatus;
  appliedOn: string;
  referenceNumber: string;
  amountReceived: string;
  nextFollowUp: string;
  notes: string;
}

function toForm(a: SchemeApplication): FormState {
  return {
    status: a.status,
    appliedOn: a.appliedOn ?? "",
    referenceNumber: a.referenceNumber ?? "",
    amountReceived: a.amountReceived ? String(a.amountReceived) : "",
    nextFollowUp: a.nextFollowUp ?? "",
    notes: a.notes ?? "",
  };
}

function ApplicationCard({
  app,
  lang,
  onUpdate,
  onDelete,
  onOpen,
}: {
  app: SchemeApplication;
  lang: Lang;
  onUpdate: Props["onUpdate"];
  onDelete: Props["onDelete"];
  onOpen: Props["onOpen"];
}) {
  const t = schemeStrings[lang];
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<FormState>(() => toForm(app));
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rejected = app.status === "rejected";
  const currentIdx = FLOW.indexOf(rejected ? "under_review" : app.status);

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const amount = form.amountReceived ? Number(form.amountReceived) : 0;
    if (Number.isNaN(amount) || amount < 0) return;
    setSaving(true);
    setError(null);
    try {
      await onUpdate(app.id, {
        status: form.status,
        appliedOn: form.appliedOn || null,
        referenceNumber: form.referenceNumber.trim() || null,
        amountReceived: amount,
        nextFollowUp: form.nextFollowUp || null,
        notes: form.notes.trim() || null,
      });
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(t.removeConfirm)) return;
    setRemoving(true);
    try {
      await onDelete(app.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setRemoving(false);
    }
  };

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => onOpen(app.schemeKey)}
            className="text-left text-base font-bold text-slate-900 hover:text-emerald-700"
          >
            {lang === "hi" ? app.schemeNameHi : app.schemeNameEn}
          </button>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span
              className={cn(
                "inline-flex rounded-full border px-2.5 py-0.5 font-semibold",
                APPLICATION_STYLES[app.status],
              )}
            >
              {t.statusLabels[app.status]}
            </span>
            {app.referenceNumber ? (
              <span className="inline-flex items-center gap-1">
                <Hash className="h-3 w-3" />
                {app.referenceNumber}
              </span>
            ) : null}
            {app.appliedOn ? (
              <span>
                {t.appliedOn}: {formatDate(app.appliedOn, lang)}
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex items-center gap-1">
          {app.website ? (
            <a
              href={app.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {t.openPortal}
            </a>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setForm(toForm(app));
              setEditing((v) => !v);
            }}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label={t.edit}
          >
            {editing ? <X className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={remove}
            disabled={removing}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            aria-label={t.remove}
          >
            {removing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Progress stepper */}
      <ol className="mt-4 grid grid-cols-5 gap-1">
        {FLOW.map((s, i) => {
          const done = i <= currentIdx;
          const isRejectStep = rejected && i === currentIdx + 1;
          return (
            <li key={s} className="flex flex-col items-center gap-1.5 text-center">
              <span
                className={cn(
                  "h-1.5 w-full rounded-full",
                  isRejectStep ? "bg-rose-400" : done ? "bg-emerald-500" : "bg-slate-200",
                )}
              />
              <span
                className={cn(
                  "text-[10px] font-medium leading-tight sm:text-xs",
                  isRejectStep
                    ? "text-rose-600"
                    : done
                      ? "text-emerald-800"
                      : "text-slate-400",
                )}
              >
                {isRejectStep ? t.statusLabels.rejected : t.statusLabels[s]}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600">
        {app.amountReceived > 0 ? (
          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
            <IndianRupee className="h-3.5 w-3.5" />
            {rupees(app.amountReceived).slice(1)} {t.received.toLowerCase()}
          </span>
        ) : null}
        {app.nextFollowUp && app.status !== "received" && app.status !== "rejected" ? (
          <span className="inline-flex items-center gap-1">
            <CalendarClock className="h-3.5 w-3.5 text-amber-600" />
            {t.followUpOn}: {formatDate(app.nextFollowUp, lang)}
          </span>
        ) : null}
      </div>
      {app.notes ? (
        <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">{app.notes}</p>
      ) : null}

      {/* Timeline */}
      {app.statusHistory.length > 1 ? (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-xs font-semibold text-slate-500 hover:text-slate-800">
            {t.timeline} ({app.statusHistory.length})
          </summary>
          <ol className="mt-3 space-y-2 border-l-2 border-emerald-100 pl-4">
            {[...app.statusHistory].reverse().map((h, i) => (
              <li key={`${h.at}-${i}`} className="relative">
                <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                <span className="font-semibold text-slate-800">
                  {t.statusLabels[h.status as ApplicationStatus] ?? h.status}
                </span>{" "}
                <span className="text-xs text-slate-500">{formatDate(h.at, lang)}</span>
              </li>
            ))}
          </ol>
        </details>
      ) : null}

      {/* Edit form */}
      {editing ? (
        <form onSubmit={save} className="mt-4 space-y-3 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4">
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">{t.status}</span>
            <div className="flex flex-wrap gap-1.5">
              {APPLICATION_STATUSES.map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => setForm((f) => ({ ...f, status: s }))}
                  aria-pressed={form.status === s}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                    form.status === s
                      ? "border-emerald-500 bg-emerald-600 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300",
                  )}
                >
                  {form.status === s ? <Check className="h-3 w-3" /> : null}
                  {t.statusLabels[s]}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600">{t.appliedOn}</span>
              <input
                type="date"
                value={form.appliedOn}
                onChange={(e) => setForm((f) => ({ ...f, appliedOn: e.target.value }))}
                className={inputCls}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600">{t.reference}</span>
              <input
                value={form.referenceNumber}
                maxLength={80}
                onChange={(e) => setForm((f) => ({ ...f, referenceNumber: e.target.value }))}
                placeholder={t.referencePlaceholder}
                className={inputCls}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600">{t.amountReceived}</span>
              <input
                inputMode="decimal"
                value={form.amountReceived}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    amountReceived: e.target.value.replace(/[^\d.]/g, ""),
                  }))
                }
                placeholder="0"
                className={inputCls}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600">{t.nextFollowUp}</span>
              <input
                type="date"
                value={form.nextFollowUp}
                onChange={(e) => setForm((f) => ({ ...f, nextFollowUp: e.target.value }))}
                className={inputCls}
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-600">{t.notes}</span>
            <textarea
              value={form.notes}
              maxLength={1000}
              rows={2}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder={t.notesPlaceholder}
              className={inputCls}
            />
          </label>
          {error ? <p className="text-sm font-medium text-rose-600">{error}</p> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
              {t.cancel}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {saving ? t.saving : t.save}
            </Button>
          </div>
        </form>
      ) : error ? (
        <p className="mt-2 text-sm font-medium text-rose-600">{error}</p>
      ) : null}
    </li>
  );
}
