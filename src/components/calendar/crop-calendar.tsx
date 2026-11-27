"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bug,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Droplets,
  Flag,
  Leaf,
  Loader2,
  Pencil,
  Scissors,
  Sprout,
  Trash2,
  TractorIcon,
  Wheat,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  apiCreateCropPlan,
  apiDeleteCropPlan,
  apiGetCalendarOverview,
  apiToggleCalendarTask,
  apiUpdateCropPlan,
  type AgendaItem,
  type CalendarOptions,
  type CalendarTask,
  type CropCalendarPlan,
  type Priority,
  type StageKey,
  type TaskCategory,
  type TaskStatus,
} from "@/lib/crop-calendar-client";
import { getToken } from "@/lib/use-auth";
import { useLanguage, type Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Translations                                                        */
/* ------------------------------------------------------------------ */

const strings = {
  en: {
    eyebrow: "Crop calendar",
    title: "Plan your whole crop season",
    subtitle:
      "Plant a crop and get a dated to-do list — from sowing to harvest — built for it.",
    loading: "Building your crop calendar...",
    signIn: "Please sign in to plan your crop season.",
    loadError: "Could not load your crop calendar. Please try again.",

    plantCrop: "Plant a crop",
    addFirst: "Plant your first crop to see its full season plan.",
    myCrops: "My crops",

    // stats
    activeCrops: "Active crops",
    tasksDone: "Tasks done",
    needsAttention: "Needs attention",
    nextHarvest: "Next harvest",
    inDays: "in {n} days",
    dueToday: "Due today",
    overdueN: "{n} overdue",
    allClear: "All clear",

    // agenda
    agendaTitle: "What to do next",
    overdueTitle: "Overdue — do these first",
    agendaEmpty: "Nothing due right now. You're on track.",
    markDone: "Mark done",

    // plan detail
    stageTitle: "Season timeline",
    sown: "Sown",
    harvest: "Harvest",
    dayOf: "Day {a} of {b}",
    tasksTitle: "Tasks for this crop",
    tabTimeline: "Timeline",
    tabMonths: "By month",
    done: "Done",
    tips: "Crop notes",
    noTasks: "No tasks in this view.",

    // task status
    statusOverdue: "Overdue",
    statusToday: "Do now",
    statusUpcoming: "Soon",
    statusFuture: "Later",
    statusDone: "Done",
    due: "Due",

    // form
    formPlant: "Plant a crop",
    formEdit: "Edit crop plan",
    crop: "Crop",
    label: "Plot name (optional)",
    labelPlaceholder: "e.g. North field",
    sowing: "Sowing date",
    area: "Area in acres (optional)",
    notes: "Notes (optional)",
    notesPlaceholder: "anything you want to remember",
    save: "Save",
    saveEdit: "Save changes",
    cancel: "Cancel",
    saving: "Saving...",
    deletePlan: "Delete this crop plan?",
    duration: "{n} days",

    // categories
    catSowing: "Sowing",
    catNursery: "Nursery",
    catFertilizer: "Fertilizer",
    catIrrigation: "Irrigation",
    catWeeding: "Weeding",
    catProtection: "Protection",
    catHarvest: "Harvest",
    catOther: "Other",

    // stages
    stgNursery: "Nursery",
    stgInitial: "Establishment",
    stgDevelopment: "Growth",
    stgMid: "Flowering",
    stgLate: "Ripening",
    stgHarvest: "Harvest",
  },
  hi: {
    eyebrow: "फसल कैलेंडर",
    title: "अपने पूरे फसल मौसम की योजना बनाएं",
    subtitle:
      "फसल लगाएं और बुवाई से कटाई तक तारीखों सहित काम की सूची पाएं।",
    loading: "आपका फसल कैलेंडर बन रहा है...",
    signIn: "फसल मौसम की योजना बनाने के लिए कृपया साइन इन करें।",
    loadError: "फसल कैलेंडर लोड नहीं हो सका। कृपया फिर कोशिश करें।",

    plantCrop: "फसल लगाएं",
    addFirst: "अपनी पहली फसल लगाएं और उसका पूरा मौसम प्लान देखें।",
    myCrops: "मेरी फसलें",

    activeCrops: "सक्रिय फसलें",
    tasksDone: "पूरे काम",
    needsAttention: "ध्यान चाहिए",
    nextHarvest: "अगली कटाई",
    inDays: "{n} दिन में",
    dueToday: "आज करना है",
    overdueN: "{n} बकाया",
    allClear: "सब ठीक",

    agendaTitle: "आगे क्या करें",
    overdueTitle: "बकाया — पहले ये करें",
    agendaEmpty: "अभी कुछ बाकी नहीं। आप सही राह पर हैं।",
    markDone: "पूरा करें",

    stageTitle: "मौसम समयरेखा",
    sown: "बुवाई",
    harvest: "कटाई",
    dayOf: "{b} में से {a}वां दिन",
    tasksTitle: "इस फसल के काम",
    tabTimeline: "समयरेखा",
    tabMonths: "महीने अनुसार",
    done: "पूरा",
    tips: "फसल जानकारी",
    noTasks: "इस दृश्य में कोई काम नहीं।",

    statusOverdue: "बकाया",
    statusToday: "अभी करें",
    statusUpcoming: "जल्द",
    statusFuture: "बाद में",
    statusDone: "पूरा",
    due: "नियत",

    formPlant: "फसल लगाएं",
    formEdit: "फसल प्लान बदलें",
    crop: "फसल",
    label: "खेत का नाम (वैकल्पिक)",
    labelPlaceholder: "जैसे उत्तर वाला खेत",
    sowing: "बुवाई की तारीख",
    area: "क्षेत्र एकड़ में (वैकल्पिक)",
    notes: "टिप्पणी (वैकल्पिक)",
    notesPlaceholder: "जो याद रखना चाहें",
    save: "सहेजें",
    saveEdit: "बदलाव सहेजें",
    cancel: "रद्द करें",
    saving: "सहेजा जा रहा है...",
    deletePlan: "यह फसल प्लान हटाएं?",
    duration: "{n} दिन",

    catSowing: "बुवाई",
    catNursery: "नर्सरी",
    catFertilizer: "खाद",
    catIrrigation: "सिंचाई",
    catWeeding: "निराई",
    catProtection: "सुरक्षा",
    catHarvest: "कटाई",
    catOther: "अन्य",

    stgNursery: "नर्सरी",
    stgInitial: "स्थापना",
    stgDevelopment: "बढ़वार",
    stgMid: "फूल अवस्था",
    stgLate: "पकाव",
    stgHarvest: "कटाई",
  },
} as const;

function fill(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? `{${k}}`));
}

/** The English and Hindi string tables share keys but not literal types. */
type Strings = { [K in keyof (typeof strings)["en"]]: string };

/* ------------------------------------------------------------------ */
/* Metadata                                                            */
/* ------------------------------------------------------------------ */

const CATEGORY_META: Record<
  TaskCategory,
  { icon: typeof Sprout; color: string; bg: string; ring: string; labelKey: keyof typeof strings.en }
> = {
  sowing: {
    icon: Sprout,
    color: "text-emerald-700",
    bg: "bg-emerald-100",
    ring: "border-emerald-200",
    labelKey: "catSowing",
  },
  nursery: {
    icon: Leaf,
    color: "text-lime-700",
    bg: "bg-lime-100",
    ring: "border-lime-200",
    labelKey: "catNursery",
  },
  fertilizer: {
    icon: TractorIcon,
    color: "text-amber-700",
    bg: "bg-amber-100",
    ring: "border-amber-200",
    labelKey: "catFertilizer",
  },
  irrigation: {
    icon: Droplets,
    color: "text-sky-700",
    bg: "bg-sky-100",
    ring: "border-sky-200",
    labelKey: "catIrrigation",
  },
  weeding: {
    icon: Scissors,
    color: "text-teal-700",
    bg: "bg-teal-100",
    ring: "border-teal-200",
    labelKey: "catWeeding",
  },
  protection: {
    icon: Bug,
    color: "text-rose-700",
    bg: "bg-rose-100",
    ring: "border-rose-200",
    labelKey: "catProtection",
  },
  harvest: {
    icon: Wheat,
    color: "text-orange-700",
    bg: "bg-orange-100",
    ring: "border-orange-200",
    labelKey: "catHarvest",
  },
  other: {
    icon: Flag,
    color: "text-slate-700",
    bg: "bg-slate-100",
    ring: "border-slate-200",
    labelKey: "catOther",
  },
};

const STATUS_META: Record<
  TaskStatus,
  { chip: string; labelKey: keyof typeof strings.en }
> = {
  overdue: { chip: "border-rose-200 bg-rose-50 text-rose-700", labelKey: "statusOverdue" },
  today: { chip: "border-sky-200 bg-sky-50 text-sky-700", labelKey: "statusToday" },
  upcoming: {
    chip: "border-amber-200 bg-amber-50 text-amber-700",
    labelKey: "statusUpcoming",
  },
  future: {
    chip: "border-slate-200 bg-slate-50 text-slate-500",
    labelKey: "statusFuture",
  },
  done: {
    chip: "border-emerald-200 bg-emerald-50 text-emerald-700",
    labelKey: "statusDone",
  },
};

const PRIORITY_DOT: Record<Priority, string> = {
  high: "bg-rose-500",
  medium: "bg-amber-500",
  low: "bg-slate-300",
};

const STAGE_LABEL_KEYS: Record<StageKey, keyof typeof strings.en> = {
  nursery: "stgNursery",
  initial: "stgInitial",
  development: "stgDevelopment",
  mid: "stgMid",
  late: "stgLate",
  harvest: "stgHarvest",
};

const STAGE_COLORS: Record<StageKey, string> = {
  nursery: "bg-lime-400",
  initial: "bg-emerald-400",
  development: "bg-emerald-500",
  mid: "bg-amber-400",
  late: "bg-orange-400",
  harvest: "bg-orange-500",
};

/** Hindi names for common crops (English name is the fallback). */
const CROP_NAMES_HI: Record<string, string> = {
  rice: "धान",
  wheat: "गेहूं",
  maize: "मक्का",
  bajra: "बाजरा",
  jowar: "ज्वार",
  barley: "जौ",
  ragi: "रागी",
  gram: "चना",
  tur: "अरहर",
  moong: "मूंग",
  urad: "उड़द",
  lentil: "मसूर",
  mustard: "सरसों",
  groundnut: "मूंगफली",
  soybean: "सोयाबीन",
  sunflower: "सूरजमुखी",
  sesame: "तिल",
  cotton: "कपास",
  sugarcane: "गन्ना",
  potato: "आलू",
  tomato: "टमाटर",
  onion: "प्याज",
  brinjal: "बैंगन",
  cauliflower: "फूलगोभी",
  cabbage: "पत्तागोभी",
  okra: "भिंडी",
  chilli: "मिर्च",
  peas: "मटर",
  garlic: "लहसुन",
  turmeric: "हल्दी",
  ginger: "अदरक",
  banana: "केला",
  mango: "आम",
};

function cropName(key: string, fallback: string | null, lang: Lang): string {
  if (lang === "hi" && CROP_NAMES_HI[key]) return CROP_NAMES_HI[key];
  return fallback ?? key;
}

/* ------------------------------------------------------------------ */
/* Date helpers                                                        */
/* ------------------------------------------------------------------ */

const locale = (lang: Lang) => (lang === "hi" ? "hi-IN" : "en-IN");

function formatDate(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale(lang), {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDayMonth(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale(lang), { day: "numeric", month: "short" });
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

/* ------------------------------------------------------------------ */
/* Small presentational pieces                                         */
/* ------------------------------------------------------------------ */

const inputClass =
  "w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100";

function StatTile({
  icon: Icon,
  label,
  value,
  hint,
  tone = "plain",
}: {
  icon: typeof CalendarDays;
  label: string;
  value: string;
  hint?: string;
  tone?: "plain" | "good" | "warn" | "harvest";
}) {
  const tones = {
    plain: "border-slate-200 bg-white",
    good: "border-emerald-200 bg-emerald-50",
    warn: "border-rose-200 bg-rose-50",
    harvest: "border-orange-200 bg-orange-50",
  } as const;
  const iconTones = {
    plain: "bg-slate-100 text-slate-600",
    good: "bg-emerald-100 text-emerald-700",
    warn: "bg-rose-100 text-rose-700",
    harvest: "bg-orange-100 text-orange-700",
  } as const;
  return (
    <div className={cn("flex items-center gap-3 rounded-2xl border p-3", tones[tone])}>
      <span
        className={cn(
          "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
          iconTones[tone],
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </span>
        <span className="block truncate text-lg font-bold leading-tight text-slate-900">
          {value}
        </span>
        {hint ? (
          <span className="block truncate text-[11px] text-slate-500">{hint}</span>
        ) : null}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Task row                                                            */
/* ------------------------------------------------------------------ */

function TaskRow({
  task,
  lang,
  t,
  onToggle,
  busy,
  showStageDetail = true,
}: {
  task: CalendarTask;
  lang: Lang;
  t: Strings;
  onToggle: (task: CalendarTask) => void;
  busy: boolean;
  showStageDetail?: boolean;
}) {
  const cat = CATEGORY_META[task.category];
  const CatIcon = cat.icon;
  const status = STATUS_META[task.status];
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-2xl border p-3 transition",
        task.done
          ? "border-slate-100 bg-slate-50/60"
          : task.status === "overdue"
            ? "border-rose-100 bg-white"
            : "border-slate-200 bg-white",
      )}
    >
      <button
        type="button"
        onClick={() => onToggle(task)}
        disabled={busy}
        aria-label={t.markDone}
        className="mt-0.5 shrink-0 disabled:opacity-50"
      >
        {busy ? (
          <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        ) : task.done ? (
          <CheckCircle2 className="h-6 w-6 text-emerald-600" />
        ) : (
          <Circle className="h-6 w-6 text-slate-300 transition hover:text-emerald-500" />
        )}
      </button>

      <span
        className={cn(
          "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
          cat.bg,
          cat.color,
        )}
      >
        <CatIcon className="h-4 w-4" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p
            className={cn(
              "text-sm font-bold",
              task.done ? "text-slate-400 line-through" : "text-slate-900",
            )}
          >
            {task.title}
          </p>
          <span className={cn("h-2 w-2 shrink-0 rounded-full", PRIORITY_DOT[task.priority])} />
        </div>
        {showStageDetail ? (
          <p
            className={cn(
              "mt-0.5 text-xs leading-5",
              task.done ? "text-slate-400" : "text-slate-600",
            )}
          >
            {task.detail}
          </p>
        ) : null}
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
            <CalendarDays className="h-3 w-3" />
            {t.due}: {formatDate(task.dueDate, lang)}
          </span>
          {!task.done ? (
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                status.chip,
              )}
            >
              {t[status.labelKey]}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Plant / edit form (modal)                                           */
/* ------------------------------------------------------------------ */

interface FormState {
  id: string | null;
  cropKey: string;
  label: string;
  sowingDate: string;
  areaAcres: string;
  notes: string;
  isActive: boolean;
}

function PlanForm({
  form,
  setForm,
  options,
  lang,
  t,
  saving,
  onSubmit,
  onClose,
}: {
  form: FormState;
  setForm: (f: FormState) => void;
  options: CalendarOptions;
  lang: Lang;
  t: Strings;
  saving: boolean;
  onSubmit: () => void;
  onClose: () => void;
}) {
  const cropsByCategory = useMemo(() => {
    const groups = new Map<string, typeof options.crops>();
    for (const c of options.crops) {
      const list = groups.get(c.category) ?? [];
      list.push(c);
      groups.set(c.category, list);
    }
    return Array.from(groups.entries());
  }, [options]);

  const selectedCrop = options.crops.find((c) => c.key === form.cropKey);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-4">
      <div className="w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <CalendarPlus className="h-5 w-5 text-emerald-600" />
            {form.id ? t.formEdit : t.formPlant}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          className="mt-4 space-y-3"
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {t.crop}
            </span>
            <select
              value={form.cropKey}
              onChange={(e) => setForm({ ...form, cropKey: e.target.value })}
              className={inputClass}
            >
              {cropsByCategory.map(([category, crops]) => (
                <optgroup key={category} label={options.categories[category] ?? category}>
                  {crops.map((c) => (
                    <option key={c.key} value={c.key}>
                      {cropName(c.key, c.name, lang)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {selectedCrop ? (
              <span className="text-[11px] text-slate-500">
                {fill(t.duration, { n: selectedCrop.durationDays })} ·{" "}
                {selectedCrop.seasons.join(", ")}
              </span>
            ) : null}
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {t.sowing}
              </span>
              <input
                type="date"
                value={form.sowingDate}
                onChange={(e) => setForm({ ...form, sowingDate: e.target.value })}
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {t.area}
              </span>
              <input
                type="number"
                min="0.1"
                step="0.1"
                value={form.areaAcres}
                onChange={(e) => setForm({ ...form, areaAcres: e.target.value })}
                className={inputClass}
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {t.label}
            </span>
            <input
              type="text"
              value={form.label}
              placeholder={t.labelPlaceholder}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              className={inputClass}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {t.notes}
            </span>
            <input
              type="text"
              value={form.notes}
              placeholder={t.notesPlaceholder}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={inputClass}
            />
          </label>

          <div className="flex items-center gap-2 pt-1">
            <Button type="submit" disabled={saving} className="flex-1 py-2.5">
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              {saving ? t.saving : form.id ? t.saveEdit : t.save}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              className="py-2.5"
            >
              {t.cancel}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

const EMPTY_FORM = (): FormState => ({
  id: null,
  cropKey: "wheat",
  label: "",
  sowingDate: todayISO(),
  areaAcres: "",
  notes: "",
  isActive: true,
});

export function CropCalendar() {
  const { lang } = useLanguage();
  const t = strings[lang];

  const [plans, setPlans] = useState<CropCalendarPlan[]>([]);
  const [agenda, setAgenda] = useState<AgendaItem[]>([]);
  const [overdue, setOverdue] = useState<AgendaItem[]>([]);
  const [options, setOptions] = useState<CalendarOptions | null>(null);
  const [totals, setTotals] = useState({ total: 0, done: 0, active: 0 });

  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<"timeline" | "months">("timeline");
  const [monthIndex, setMonthIndex] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM());
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const applyOverview = useCallback(
    (data: Awaited<ReturnType<typeof apiGetCalendarOverview>>) => {
      setPlans(data.plans);
      setAgenda(data.agenda);
      setOverdue(data.overdue);
      setOptions(data.options);
      setTotals({
        total: data.totalTasks,
        done: data.doneTasks,
        active: data.activePlanCount,
      });
      setSelectedPlanId((prev) => {
        if (prev && data.plans.some((p) => p.plan.id === prev)) return prev;
        return data.plans[0]?.plan.id ?? null;
      });
    },
    [],
  );

  const load = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setNeedsAuth(true);
      setLoading(false);
      return;
    }
    try {
      const data = await apiGetCalendarOverview(token, true);
      applyOverview(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setLoading(false);
    }
  }, [applyOverview, t.loadError]);

  useEffect(() => {
    void load();
  }, [load]);

  /* --- Mutations ---------------------------------------------------- */

  const refreshAfter = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    const data = await apiGetCalendarOverview(token, true);
    applyOverview(data);
  }, [applyOverview]);

  const openPlant = () => {
    setForm(EMPTY_FORM());
    setFormOpen(true);
  };

  const openEdit = (plan: CropCalendarPlan) => {
    setForm({
      id: plan.plan.id,
      cropKey: plan.plan.cropKey,
      label: plan.plan.label ?? "",
      sowingDate: plan.plan.sowingDate,
      areaAcres: plan.plan.areaAcres != null ? String(plan.plan.areaAcres) : "",
      notes: plan.plan.notes ?? "",
      isActive: plan.plan.isActive,
    });
    setFormOpen(true);
  };

  const submitForm = async () => {
    const token = getToken();
    if (!token) return;
    setSaving(true);
    try {
      const payload = {
        cropKey: form.cropKey,
        label: form.label.trim() || null,
        sowingDate: form.sowingDate || todayISO(),
        areaAcres: form.areaAcres ? Number(form.areaAcres) : null,
        notes: form.notes.trim() || null,
        isActive: form.isActive,
      };
      const result = form.id
        ? await apiUpdateCropPlan(token, form.id, payload)
        : await apiCreateCropPlan(token, payload);
      setFormOpen(false);
      setSelectedPlanId(result.plan.id);
      await refreshAfter();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setSaving(false);
    }
  };

  const removePlan = async (id: string) => {
    if (typeof window !== "undefined" && !window.confirm(t.deletePlan)) return;
    const token = getToken();
    if (!token) return;
    try {
      await apiDeleteCropPlan(token, id);
      await refreshAfter();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loadError);
    }
  };

  const toggleTask = async (planId: string, task: CalendarTask) => {
    const token = getToken();
    if (!token) return;
    setTogglingId(task.id);
    try {
      const updated = await apiToggleCalendarTask(
        token,
        planId,
        task.id,
        !task.done,
      );
      // Splice the updated plan back in and refresh the cross-plan agenda.
      setPlans((prev) =>
        prev.map((p) => (p.plan.id === planId ? updated : p)),
      );
      await refreshAfter();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setTogglingId(null);
    }
  };

  /* --- Derived ------------------------------------------------------ */

  const selectedPlan = useMemo(
    () => plans.find((p) => p.plan.id === selectedPlanId) ?? plans[0] ?? null,
    [plans, selectedPlanId],
  );

  const nextHarvest = useMemo(() => {
    const upcoming = plans
      .map((p) => ({ plan: p, days: p.progress.daysToHarvest }))
      .filter((x) => x.days >= 0)
      .sort((a, b) => a.days - b.days);
    return upcoming[0] ?? null;
  }, [plans]);

  // Reset the month pager when switching plans; default to the current month.
  useEffect(() => {
    if (!selectedPlan) return;
    const nowKey = todayISO().slice(0, 7);
    const idx = selectedPlan.months.findIndex((m) => m.month >= nowKey);
    setMonthIndex(idx >= 0 ? idx : 0);
  }, [selectedPlanId, selectedPlan]);

  /* --- Render ------------------------------------------------------- */

  if (loading) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <p className="text-sm text-slate-500">{t.loading}</p>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <Card className="mx-auto max-w-xl p-6 text-center">
        <CalendarDays className="mx-auto h-10 w-10 text-emerald-600" />
        <p className="mt-3 text-sm font-medium text-slate-700">{t.signIn}</p>
      </Card>
    );
  }

  return (
    <section className="mx-auto flex max-w-[1600px] flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white">
          <CalendarDays className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
            {t.eyebrow}
          </p>
          <h1 className="truncate text-xl font-bold text-slate-900 sm:text-2xl">
            {t.title}
          </h1>
          <p className="hidden truncate text-sm text-slate-500 sm:block">
            {t.subtitle}
          </p>
        </div>
        <Button onClick={openPlant} className="px-4 py-2.5">
          <CalendarPlus className="h-4 w-4" />
          {t.plantCrop}
        </Button>
      </div>

      {error ? (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      ) : null}

      {plans.length === 0 ? (
        <Card className="flex flex-col items-center gap-4 p-10 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-700">
            <Sprout className="h-8 w-8" />
          </span>
          <p className="max-w-sm text-sm text-slate-600">{t.addFirst}</p>
          <Button onClick={openPlant} className="px-5 py-2.5">
            <CalendarPlus className="h-4 w-4" />
            {t.plantCrop}
          </Button>
        </Card>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile
              icon={Sprout}
              label={t.activeCrops}
              value={String(totals.active)}
              tone="good"
            />
            <StatTile
              icon={CheckCircle2}
              label={t.tasksDone}
              value={`${totals.done}/${totals.total}`}
              hint={
                totals.total > 0
                  ? `${Math.round((totals.done / totals.total) * 100)}%`
                  : undefined
              }
            />
            <StatTile
              icon={overdue.length > 0 ? AlertTriangle : Clock}
              label={t.needsAttention}
              value={
                overdue.length > 0
                  ? fill(t.overdueN, { n: overdue.length })
                  : t.allClear
              }
              tone={overdue.length > 0 ? "warn" : "plain"}
            />
            <StatTile
              icon={Wheat}
              label={t.nextHarvest}
              value={
                nextHarvest
                  ? nextHarvest.days === 0
                    ? t.dueToday
                    : fill(t.inDays, { n: nextHarvest.days })
                  : "—"
              }
              hint={
                nextHarvest
                  ? cropName(
                      nextHarvest.plan.plan.cropKey,
                      nextHarvest.plan.plan.cropName,
                      lang,
                    )
                  : undefined
              }
              tone="harvest"
            />
          </div>

          {/* Crop selector chips */}
          <div className="scroll-slim flex items-center gap-2 overflow-x-auto pb-1">
            <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {t.myCrops}
            </span>
            {plans.map((p) => {
              const active = p.plan.id === selectedPlan?.plan.id;
              return (
                <button
                  key={p.plan.id}
                  type="button"
                  onClick={() => setSelectedPlanId(p.plan.id)}
                  className={cn(
                    "flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                    active
                      ? "border-emerald-300 bg-emerald-100 text-emerald-900"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                  )}
                >
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      p.progress.overdueTasks > 0
                        ? "bg-rose-500"
                        : "bg-emerald-500",
                    )}
                  />
                  {p.plan.label?.trim() ||
                    cropName(p.plan.cropKey, p.plan.cropName, lang)}
                </button>
              );
            })}
          </div>

          {/* Agenda + detail */}
          <div className="grid gap-4 xl:grid-cols-[0.85fr_1.15fr]">
            <AgendaPanel
              agenda={agenda}
              overdue={overdue}
              lang={lang}
              t={t}
              togglingId={togglingId}
              onToggle={(item) => toggleTask(item.planId, item.task)}
              onOpenPlan={(id) => setSelectedPlanId(id)}
            />

            {selectedPlan ? (
              <PlanDetail
                plan={selectedPlan}
                lang={lang}
                t={t}
                detailTab={detailTab}
                setDetailTab={setDetailTab}
                monthIndex={monthIndex}
                setMonthIndex={setMonthIndex}
                togglingId={togglingId}
                onToggle={(task) => toggleTask(selectedPlan.plan.id, task)}
                onEdit={() => openEdit(selectedPlan)}
                onDelete={() => removePlan(selectedPlan.plan.id)}
              />
            ) : null}
          </div>
        </>
      )}

      {formOpen && options ? (
        <PlanForm
          form={form}
          setForm={setForm}
          options={options}
          lang={lang}
          t={t}
          saving={saving}
          onSubmit={submitForm}
          onClose={() => setFormOpen(false)}
        />
      ) : null}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Agenda panel                                                        */
/* ------------------------------------------------------------------ */

function AgendaPanel({
  agenda,
  overdue,
  lang,
  t,
  togglingId,
  onToggle,
  onOpenPlan,
}: {
  agenda: AgendaItem[];
  overdue: AgendaItem[];
  lang: Lang;
  t: Strings;
  togglingId: string | null;
  onToggle: (item: AgendaItem) => void;
  onOpenPlan: (planId: string) => void;
}) {
  const renderItem = (item: AgendaItem) => {
    const cat = CATEGORY_META[item.task.category];
    const CatIcon = cat.icon;
    const status = STATUS_META[item.task.status];
    return (
      <div
        key={`${item.planId}-${item.task.id}`}
        className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3"
      >
        <button
          type="button"
          onClick={() => onToggle(item)}
          disabled={togglingId === item.task.id}
          aria-label={t.markDone}
          className="mt-0.5 shrink-0 disabled:opacity-50"
        >
          {togglingId === item.task.id ? (
            <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
          ) : (
            <Circle className="h-6 w-6 text-slate-300 transition hover:text-emerald-500" />
          )}
        </button>
        <span
          className={cn(
            "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
            cat.bg,
            cat.color,
          )}
        >
          <CatIcon className="h-4 w-4" />
        </span>
        <button
          type="button"
          onClick={() => onOpenPlan(item.planId)}
          className="min-w-0 flex-1 text-left"
        >
          <p className="truncate text-sm font-bold text-slate-900">
            {item.task.title}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <Leaf className="h-3 w-3" />
              {cropName(item.cropKey, item.cropName, lang)}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3 w-3" />
              {formatDayMonth(item.task.dueDate, lang)}
            </span>
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                status.chip,
              )}
            >
              {t[status.labelKey]}
            </span>
          </p>
        </button>
      </div>
    );
  };

  return (
    <Card className="flex flex-col p-5">
      {overdue.length > 0 ? (
        <div className="mb-4">
          <h2 className="flex items-center gap-2 text-sm font-bold text-rose-700">
            <AlertTriangle className="h-4 w-4" />
            {t.overdueTitle}
          </h2>
          <div className="mt-2 space-y-2">{overdue.map(renderItem)}</div>
        </div>
      ) : null}

      <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
        <Clock className="h-4 w-4 text-emerald-600" />
        {t.agendaTitle}
      </h2>
      {agenda.length === 0 ? (
        <div className="mt-3 flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
          <CheckCircle2 className="h-8 w-8 text-emerald-500" />
          <p className="text-sm text-slate-500">{t.agendaEmpty}</p>
        </div>
      ) : (
        <div className="mt-2 space-y-2">{agenda.map(renderItem)}</div>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Plan detail (timeline + tasks + months)                             */
/* ------------------------------------------------------------------ */

function PlanDetail({
  plan,
  lang,
  t,
  detailTab,
  setDetailTab,
  monthIndex,
  setMonthIndex,
  togglingId,
  onToggle,
  onEdit,
  onDelete,
}: {
  plan: CropCalendarPlan;
  lang: Lang;
  t: Strings;
  detailTab: "timeline" | "months";
  setDetailTab: (v: "timeline" | "months") => void;
  monthIndex: number;
  setMonthIndex: (updater: number) => void;
  togglingId: string | null;
  onToggle: (task: CalendarTask) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { progress } = plan;
  const name = cropName(plan.plan.cropKey, plan.plan.cropName, lang);

  const activeMonth = plan.months[monthIndex] ?? null;
  const monthTasks = useMemo(() => {
    if (!activeMonth) return [];
    const ids = new Set(activeMonth.taskIds);
    return plan.tasks.filter((task) => ids.has(task.id));
  }, [activeMonth, plan.tasks]);

  return (
    <Card className="flex flex-col p-5">
      {/* Detail header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Leaf className="h-5 w-5" />
            </span>
            {name}
            {plan.plan.label ? (
              <span className="text-sm font-medium text-slate-400">
                · {plan.plan.label}
              </span>
            ) : null}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {t.sown} {formatDate(plan.plan.sowingDate, lang)} ·{" "}
            {fill(t.dayOf, {
              a: Math.max(0, progress.daysAfterSowing),
              b: progress.durationDays,
            })}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onEdit}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label={t.formEdit}
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
            aria-label={t.deletePlan}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Stage timeline */}
      <div className="mt-4">
        <div className="flex gap-1">
          {plan.stages
            .filter((s) => s.key !== "nursery" || s.dayFrom >= 0)
            .map((s) => (
              <div
                key={s.key}
                style={{ flexGrow: Math.max(1, s.dayTo - s.dayFrom) }}
                className={cn(
                  "min-w-0 basis-0 rounded-lg border px-2 py-1.5 text-center",
                  s.isCurrent
                    ? "border-emerald-300 bg-emerald-50"
                    : "border-slate-200 bg-slate-50",
                )}
              >
                <div className={cn("mx-auto h-1.5 w-full rounded-full", STAGE_COLORS[s.key])} />
                <p
                  className={cn(
                    "mt-1 truncate text-[10px] font-bold",
                    s.isCurrent ? "text-emerald-900" : "text-slate-600",
                  )}
                >
                  {t[STAGE_LABEL_KEYS[s.key]]}
                </p>
              </div>
            ))}
        </div>
        <div className="relative mt-3 h-2 rounded-full bg-slate-100">
          <div
            className="h-2 rounded-full bg-emerald-500"
            style={{ width: `${progress.seasonProgressPct}%` }}
          />
          <span
            className="absolute -top-1 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-white bg-emerald-600 shadow"
            style={{ left: `${progress.seasonProgressPct}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
          <span>{t.sown}</span>
          <span className="font-semibold text-orange-600">
            {t.harvest} · {formatDate(plan.harvestDate, lang)}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-5 flex items-center justify-between gap-2">
        <div className="inline-flex rounded-2xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => setDetailTab("timeline")}
            className={cn(
              "rounded-xl px-3 py-1.5 text-xs font-semibold transition",
              detailTab === "timeline"
                ? "bg-white text-emerald-700 shadow-sm"
                : "text-slate-500",
            )}
          >
            {t.tabTimeline}
          </button>
          <button
            type="button"
            onClick={() => setDetailTab("months")}
            className={cn(
              "rounded-xl px-3 py-1.5 text-xs font-semibold transition",
              detailTab === "months"
                ? "bg-white text-emerald-700 shadow-sm"
                : "text-slate-500",
            )}
          >
            {t.tabMonths}
          </button>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          {progress.doneTasks}/{progress.totalTasks} {t.done}
        </span>
      </div>

      {/* Tab body */}
      {detailTab === "timeline" ? (
        <div className="scroll-slim mt-3 max-h-[520px] space-y-2 overflow-y-auto pr-1">
          {plan.tasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              lang={lang}
              t={t}
              busy={togglingId === task.id}
              onToggle={onToggle}
            />
          ))}
        </div>
      ) : (
        <div className="mt-3">
          {plan.months.length > 0 && activeMonth ? (
            <>
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2">
                <button
                  type="button"
                  onClick={() => setMonthIndex(Math.max(0, monthIndex - 1))}
                  disabled={monthIndex === 0}
                  className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white disabled:opacity-30"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="text-center">
                  <p className="text-sm font-bold text-slate-900">
                    {activeMonth.label}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {activeMonth.doneCount}/{activeMonth.taskCount} {t.done}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setMonthIndex(Math.min(plan.months.length - 1, monthIndex + 1))
                  }
                  disabled={monthIndex >= plan.months.length - 1}
                  className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white disabled:opacity-30"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="scroll-slim mt-3 max-h-[440px] space-y-2 overflow-y-auto pr-1">
                {monthTasks.length > 0 ? (
                  monthTasks.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      lang={lang}
                      t={t}
                      busy={togglingId === task.id}
                      onToggle={onToggle}
                    />
                  ))
                ) : (
                  <p className="py-6 text-center text-sm text-slate-500">
                    {t.noTasks}
                  </p>
                )}
              </div>
            </>
          ) : (
            <p className="py-6 text-center text-sm text-slate-500">{t.noTasks}</p>
          )}
        </div>
      )}

      {/* Tips */}
      {plan.tips.length > 0 ? (
        <div className="mt-4 border-t border-slate-100 pt-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <Leaf className="h-3.5 w-3.5 text-emerald-600" />
            {t.tips}
          </p>
          <ul className="mt-2 space-y-1">
            {plan.tips.map((tip) => (
              <li key={tip} className="text-xs leading-5 text-slate-600">
                • {tip}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}
