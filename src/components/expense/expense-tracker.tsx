"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bug,
  CalendarDays,
  Droplets,
  IndianRupee,
  Leaf,
  Loader2,
  Package,
  Pencil,
  Plus,
  ReceiptText,
  Sprout,
  Trash2,
  Truck,
  Users,
  Wallet,
  Wrench,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  apiCreateExpense,
  apiDeleteExpense,
  apiGetExpenseSummary,
  apiListExpenses,
  apiUpdateExpense,
  type Expense,
  type ExpenseSummary,
} from "@/lib/expense-client";
import { getToken } from "@/lib/use-auth";
import { useLanguage, type Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Translations                                                        */
/* ------------------------------------------------------------------ */

const strings = {
  en: {
    title: "Expense tracker",
    subtitle: "Keep track of every rupee you spend on your farm.",
    addTitle: "Add an expense",
    editTitle: "Edit expense",
    addHint: "Pick a category, enter the amount, and save. It takes a few seconds.",
    category: "What did you spend on?",
    amount: "Amount (₹)",
    crop: "Crop (optional)",
    date: "Date",
    note: "Note (optional)",
    notePlaceholder: "e.g. 2 bags of urea",
    cropPlaceholder: "e.g. Wheat",
    add: "Add expense",
    save: "Save changes",
    cancel: "Cancel",
    saving: "Saving...",
    spentThisMonth: "Spent this month",
    spentThisYear: "This year",
    spentAllTime: "All time",
    entries: "entries recorded",
    topSpend: "Biggest spend",
    monthlyTrend: "Monthly spending",
    monthlyHint: "Last 6 months",
    byCategory: "Where your money goes",
    byCategoryHint: "Share of your total spending",
    history: "All expenses",
    historyHint: "Newest first",
    empty: "No expenses yet. Add your first one above to start tracking.",
    emptyChart: "Your spending chart will appear once you add expenses.",
    loadError: "Could not load your expenses. Please try again.",
    amountError: "Enter an amount greater than 0.",
    deleteConfirm: "Delete this expense?",
    thCategory: "Category",
    thCrop: "Crop",
    thDate: "Date",
    thNote: "Note",
    thAmount: "Amount",
    thActions: "",
    ofTotal: "of total",
  },
  hi: {
    title: "खर्च ट्रैकर",
    subtitle: "अपने खेत पर खर्च किए गए हर रुपये का हिसाब रखें।",
    addTitle: "खर्च जोड़ें",
    editTitle: "खर्च बदलें",
    addHint: "श्रेणी चुनें, राशि भरें और सहेजें। कुछ ही सेकंड लगेंगे।",
    category: "किस चीज़ पर खर्च हुआ?",
    amount: "राशि (₹)",
    crop: "फसल (वैकल्पिक)",
    date: "तारीख",
    note: "टिप्पणी (वैकल्पिक)",
    notePlaceholder: "जैसे यूरिया की 2 बोरी",
    cropPlaceholder: "जैसे गेहूं",
    add: "खर्च जोड़ें",
    save: "बदलाव सहेजें",
    cancel: "रद्द करें",
    saving: "सहेजा जा रहा है...",
    spentThisMonth: "इस महीने खर्च",
    spentThisYear: "इस साल",
    spentAllTime: "कुल खर्च",
    entries: "प्रविष्टियाँ दर्ज",
    topSpend: "सबसे बड़ा खर्च",
    monthlyTrend: "महीनेवार खर्च",
    monthlyHint: "पिछले 6 महीने",
    byCategory: "आपका पैसा कहाँ जाता है",
    byCategoryHint: "कुल खर्च में हिस्सा",
    history: "सभी खर्च",
    historyHint: "नए पहले",
    empty: "अभी कोई खर्च नहीं है। ट्रैक करना शुरू करने के लिए ऊपर पहला खर्च जोड़ें।",
    emptyChart: "खर्च जोड़ने पर यहाँ आपका चार्ट दिखेगा।",
    loadError: "आपके खर्च लोड नहीं हो सके। कृपया फिर से कोशिश करें।",
    amountError: "0 से बड़ी राशि दर्ज करें।",
    deleteConfirm: "यह खर्च हटाएं?",
    thCategory: "श्रेणी",
    thCrop: "फसल",
    thDate: "तारीख",
    thNote: "टिप्पणी",
    thAmount: "राशि",
    thActions: "",
    ofTotal: "कुल का",
  },
} as const;

/* ------------------------------------------------------------------ */
/* Category metadata (icon + bilingual label + colour)                 */
/* ------------------------------------------------------------------ */

const CATEGORY_META: Record<
  string,
  { en: string; hi: string; icon: typeof Sprout; color: string }
> = {
  seed: { en: "Seeds", hi: "बीज", icon: Sprout, color: "#16a34a" },
  fertilizer: { en: "Fertilizer", hi: "खाद", icon: Leaf, color: "#0ea5e9" },
  pesticide: { en: "Pesticide", hi: "कीटनाशक", icon: Bug, color: "#f59e0b" },
  labour: { en: "Labour", hi: "मज़दूरी", icon: Users, color: "#8b5cf6" },
  irrigation: { en: "Irrigation", hi: "सिंचाई", icon: Droplets, color: "#06b6d4" },
  equipment: { en: "Equipment", hi: "उपकरण", icon: Wrench, color: "#64748b" },
  transport: { en: "Transport", hi: "परिवहन", icon: Truck, color: "#e11d48" },
  other: { en: "Other", hi: "अन्य", icon: Package, color: "#475569" },
};

function categoryLabel(key: string, lang: Lang): string {
  const meta = CATEGORY_META[key];
  if (meta) return meta[lang];
  return key.charAt(0).toUpperCase() + key.slice(1);
}

function categoryIcon(key: string) {
  return CATEGORY_META[key]?.icon ?? Package;
}

function categoryColor(key: string): string {
  return CATEGORY_META[key]?.color ?? "#475569";
}

function rupees(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/* Shared column template so the history header and rows always line up. */
const ROW_COLS =
  "md:grid-cols-[1.4fr_0.9fr_1fr_1.7fr_0.9fr_4.5rem]";

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

interface FormState {
  id: string | null;
  category: string;
  amount: string;
  crop: string;
  note: string;
  spentOn: string;
}

const EMPTY_FORM: FormState = {
  id: null,
  category: "seed",
  amount: "",
  crop: "",
  note: "",
  spentOn: todayISO(),
};

export function ExpenseTracker() {
  const { lang } = useLanguage();
  const t = strings[lang];

  const [summary, setSummary] = useState<ExpenseSummary | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const categories = summary?.categories?.length
    ? summary.categories
    : Object.keys(CATEGORY_META);

  const refresh = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const [s, list] = await Promise.all([
        apiGetExpenseSummary(token, 6),
        apiListExpenses(token, { limit: 100 }),
      ]);
      setSummary(s);
      setExpenses(list);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setLoading(false);
    }
  }, [t.loadError]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setFormError(null);
  };

  const startEdit = (e: Expense) => {
    setForm({
      id: e.id,
      category: e.category,
      amount: String(e.amount),
      crop: e.crop ?? "",
      note: e.note ?? "",
      spentOn: e.spentOn,
    });
    setFormError(null);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const amount = Number(form.amount);
    if (!form.amount || Number.isNaN(amount) || amount <= 0) {
      setFormError(t.amountError);
      return;
    }
    const token = getToken();
    if (!token) return;

    setSaving(true);
    setFormError(null);
    const payload = {
      category: form.category,
      amount,
      crop: form.crop.trim() || null,
      note: form.note.trim() || null,
      spentOn: form.spentOn || todayISO(),
    };
    try {
      if (form.id) {
        await apiUpdateExpense(token, form.id, payload);
      } else {
        await apiCreateExpense(token, payload);
      }
      resetForm();
      await refresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (typeof window !== "undefined" && !window.confirm(t.deleteConfirm)) {
      return;
    }
    const token = getToken();
    if (!token) return;
    setDeletingId(id);
    try {
      await apiDeleteExpense(token, id);
      if (form.id === id) resetForm();
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setDeletingId(null);
    }
  };

  const chartData = useMemo(
    () =>
      (summary?.byMonth ?? []).map((m) => ({
        label: m.label,
        total: m.total,
      })),
    [summary],
  );

  const hasChartData = useMemo(
    () => chartData.some((d) => d.total > 0),
    [chartData],
  );

  const totalForShare = Math.max(1, summary?.totalAllTime ?? 0);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-[1400px] flex-col gap-8">
      {/* ---------------- Band 1: header ---------------- */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white">
            <Wallet className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              {t.title}
            </h1>
            <p className="text-sm text-slate-500">{t.subtitle}</p>
          </div>
        </div>
        <p className="text-sm text-slate-500">
          <span className="font-semibold text-slate-900">
            {summary?.expenseCount ?? 0}
          </span>{" "}
          {t.entries}
        </p>
      </header>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      ) : null}

      {/* ---------------- Band 2: totals strip ---------------- */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={t.spentThisMonth}
          value={rupees(summary?.totalThisMonth ?? 0)}
          tone="emerald"
          icon={<IndianRupee className="h-5 w-5" />}
        />
        <StatCard
          label={t.spentThisYear}
          value={rupees(summary?.totalThisYear ?? 0)}
          tone="sky"
          icon={<CalendarDays className="h-5 w-5" />}
        />
        <StatCard
          label={t.spentAllTime}
          value={rupees(summary?.totalAllTime ?? 0)}
          tone="violet"
          icon={<Wallet className="h-5 w-5" />}
        />
        <StatCard
          label={t.topSpend}
          value={
            summary?.topCategory
              ? categoryLabel(summary.topCategory, lang)
              : "—"
          }
          tone="amber"
          icon={<ReceiptText className="h-5 w-5" />}
        />
      </div>

      {/* ---------------- Band 3: add / edit expense ---------------- */}
      <Card className="p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {form.id ? t.editTitle : t.addTitle}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">{t.addHint}</p>
          </div>
          {form.id ? (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label={t.cancel}
            >
              <X className="h-5 w-5" />
            </button>
          ) : null}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Category tiles — one wide row across the page */}
          <fieldset>
            <legend className="mb-2.5 text-sm font-medium text-slate-700">
              {t.category}
            </legend>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
              {categories.map((key) => {
                const Icon = categoryIcon(key);
                const active = form.category === key;
                return (
                  <button
                    type="button"
                    key={key}
                    onClick={() => setForm((f) => ({ ...f, category: key }))}
                    aria-pressed={active}
                    className={cn(
                      "flex flex-col items-center justify-center gap-2 rounded-2xl border px-2 py-4 text-xs font-semibold transition",
                      active
                        ? "border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-100"
                        : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-slate-50",
                    )}
                  >
                    <Icon
                      className="h-6 w-6"
                      style={{ color: categoryColor(key) }}
                    />
                    {categoryLabel(key, lang)}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Fields — one horizontal row on desktop */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">
                {t.amount}
              </span>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-slate-400">
                  ₹
                </span>
                <input
                  inputMode="decimal"
                  value={form.amount}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      amount: e.target.value.replace(/[^\d.]/g, ""),
                    }))
                  }
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-9 pr-4 text-lg font-semibold outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                  placeholder="0"
                />
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">
                {t.crop}
              </span>
              <input
                value={form.crop}
                onChange={(e) =>
                  setForm((f) => ({ ...f, crop: e.target.value }))
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                placeholder={t.cropPlaceholder}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">
                {t.date}
              </span>
              <input
                type="date"
                max={todayISO()}
                value={form.spentOn}
                onChange={(e) =>
                  setForm((f) => ({ ...f, spentOn: e.target.value }))
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">
                {t.note}
              </span>
              <input
                value={form.note}
                onChange={(e) =>
                  setForm((f) => ({ ...f, note: e.target.value }))
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                placeholder={t.notePlaceholder}
              />
            </label>
          </div>

          {formError ? (
            <p className="text-sm font-medium text-rose-600">{formError}</p>
          ) : null}

          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
            <button
              type="submit"
              disabled={saving}
              className={buttonStyles("primary", "min-w-[200px] justify-center")}
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t.saving}
                </>
              ) : (
                <>
                  {form.id ? (
                    <Pencil className="h-4 w-4" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  {form.id ? t.save : t.add}
                </>
              )}
            </button>
            {form.id ? (
              <Button type="button" variant="secondary" onClick={resetForm}>
                {t.cancel}
              </Button>
            ) : null}
          </div>
        </form>
      </Card>

      {/* ---------------- Band 4: monthly spending ---------------- */}
      <Card className="p-6 sm:p-7">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">
            {t.monthlyTrend}
          </h2>
          <span className="text-xs font-medium text-slate-500">
            {t.monthlyHint}
          </span>
        </div>

        {hasChartData ? (
          <div className="mt-5 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 8, left: 8, bottom: 0 }}
                barCategoryGap="24%"
              >
                <CartesianGrid
                  strokeDasharray="4 4"
                  stroke="#e2e8f0"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                  stroke="#64748b"
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                  stroke="#64748b"
                  width={70}
                  tickFormatter={(v) => rupees(Number(v))}
                />
                <Tooltip
                  cursor={{ fill: "rgba(16,185,129,0.06)" }}
                  contentStyle={{
                    borderRadius: 16,
                    border: "1px solid #e2e8f0",
                  }}
                  formatter={(value) => [rupees(Number(value)), ""]}
                />
                <Bar dataKey="total" fill="#16a34a" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
            {t.emptyChart}
          </p>
        )}
      </Card>

      {/* ---------------- Band 5: category breakdown ---------------- */}
      <Card className="p-6 sm:p-7">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">{t.byCategory}</h2>
          <span className="text-xs font-medium text-slate-500">
            {t.byCategoryHint}
          </span>
        </div>

        {summary && summary.byCategory.length > 0 ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {summary.byCategory.map((c) => {
              const Icon = categoryIcon(c.category);
              const color = categoryColor(c.category);
              const share = (c.total / totalForShare) * 100;
              return (
                <div
                  key={c.category}
                  className="rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${color}1a` }}
                    >
                      <Icon className="h-5 w-5" style={{ color }} />
                    </span>
                    <span className="text-sm font-semibold text-slate-800">
                      {categoryLabel(c.category, lang)}
                    </span>
                  </div>

                  <p className="mt-3 text-xl font-bold text-slate-900">
                    {rupees(c.total)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {share.toFixed(0)}% {t.ofTotal} · {c.count}
                  </p>

                  <div className="mt-3 h-2 rounded-full bg-slate-100">
                    <div
                      className="h-2 rounded-full transition-all"
                      style={{
                        width: `${Math.max(share, 2)}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
            {t.empty}
          </p>
        )}
      </Card>

      {/* ---------------- Band 6: full expense list ---------------- */}
      <Card className="overflow-hidden p-6 sm:p-7">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">{t.history}</h2>
          <span className="text-xs font-medium text-slate-500">
            {t.historyHint}
          </span>
        </div>

        {expenses.length === 0 ? (
          <p className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
            {t.empty}
          </p>
        ) : (
          <div className="mt-5">
            {/* Column headers (desktop only) */}
            <div
              className={cn(
                "hidden gap-4 border-b border-slate-200 px-3 pb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500 md:grid",
                ROW_COLS,
              )}
            >
              <span>{t.thCategory}</span>
              <span>{t.thCrop}</span>
              <span>{t.thDate}</span>
              <span>{t.thNote}</span>
              <span className="text-right">{t.thAmount}</span>
              <span />
            </div>

            <div className="divide-y divide-slate-100">
              {expenses.map((e) => {
                const Icon = categoryIcon(e.category);
                const color = categoryColor(e.category);
                return (
                  <div
                    key={e.id}
                    className={cn(
                      "flex flex-col gap-2 px-3 py-4 transition hover:bg-slate-50/70 md:grid md:items-center md:gap-4",
                      ROW_COLS,
                    )}
                  >
                    {/* Category */}
                    <span className="flex items-center gap-2.5">
                      <span
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                        style={{ backgroundColor: `${color}1a` }}
                      >
                        <Icon className="h-4 w-4" style={{ color }} />
                      </span>
                      <span className="text-sm font-semibold text-slate-900">
                        {categoryLabel(e.category, lang)}
                      </span>
                    </span>

                    {/* Crop */}
                    <span className="text-sm text-slate-600">
                      {e.crop ? (
                        <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          {e.crop}
                        </span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </span>

                    {/* Date */}
                    <span className="text-sm text-slate-600">
                      {formatDate(e.spentOn, lang)}
                    </span>

                    {/* Note */}
                    <span className="truncate text-sm text-slate-600">
                      {e.note || <span className="text-slate-300">—</span>}
                    </span>

                    {/* Amount */}
                    <span className="text-base font-bold text-slate-900 md:text-right">
                      {rupees(e.amount)}
                    </span>

                    {/* Actions */}
                    <span className="flex gap-1 md:justify-end">
                      <button
                        type="button"
                        onClick={() => startEdit(e)}
                        aria-label={lang === "hi" ? "बदलें" : "Edit"}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white hover:text-emerald-700"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(e.id)}
                        disabled={deletingId === e.id}
                        aria-label={lang === "hi" ? "हटाएँ" : "Delete"}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                      >
                        {deletingId === e.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Card>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Stat card                                                           */
/* ------------------------------------------------------------------ */

const TONES = {
  emerald: "bg-emerald-50 text-emerald-700",
  sky: "bg-sky-50 text-sky-700",
  violet: "bg-violet-50 text-violet-700",
  amber: "bg-amber-50 text-amber-700",
} as const;

function StatCard({
  label,
  value,
  tone,
  icon,
}: {
  label: string;
  value: string;
  tone: keyof typeof TONES;
  icon: React.ReactNode;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
          {label}
        </p>
        <span
          className={cn(
            "inline-flex h-9 w-9 items-center justify-center rounded-xl",
            TONES[tone],
          )}
        >
          {icon}
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
    </Card>
  );
}
