"use client";

/**
 * Client for the FastAPI expense-tracker endpoints. Mirrors the conventions in
 * `auth-client.ts`: talks to NEXT_PUBLIC_API_BASE_URL, maps snake_case backend
 * fields to camelCase, and attaches the bearer token on every call.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export type ExpenseCategory =
  | "seed"
  | "fertilizer"
  | "pesticide"
  | "labour"
  | "irrigation"
  | "equipment"
  | "transport"
  | "other";

export interface Expense {
  id: string;
  category: string;
  amount: number;
  note: string | null;
  crop: string | null;
  spentOn: string; // ISO date
  createdAt: string;
}

export interface ExpenseInput {
  category: string;
  amount: number;
  note?: string | null;
  crop?: string | null;
  spentOn?: string | null; // ISO date; backend defaults to today
}

export interface CategoryTotal {
  category: string;
  total: number;
  count: number;
}

export interface MonthlyTotal {
  month: string;
  label: string;
  total: number;
}

export interface ExpenseSummary {
  currency: string;
  totalAllTime: number;
  totalThisMonth: number;
  totalThisYear: number;
  expenseCount: number;
  topCategory: string | null;
  byCategory: CategoryTotal[];
  byMonth: MonthlyTotal[];
  recent: Expense[];
  categories: string[];
}

// --- Backend (snake_case) shapes -------------------------------------------

interface BackendExpense {
  id: string;
  category: string;
  amount: number;
  note: string | null;
  crop: string | null;
  spent_on: string;
  created_at: string;
}

interface BackendSummary {
  currency: string;
  total_all_time: number;
  total_this_month: number;
  total_this_year: number;
  expense_count: number;
  top_category: string | null;
  by_category: { category: string; total: number; count: number }[];
  by_month: { month: string; label: string; total: number }[];
  recent: BackendExpense[];
  categories: string[];
}

function mapExpense(e: BackendExpense): Expense {
  return {
    id: e.id,
    category: e.category,
    amount: Number(e.amount),
    note: e.note,
    crop: e.crop,
    spentOn: e.spent_on,
    createdAt: e.created_at,
  };
}

function parseError(data: unknown): string {
  const detail = (data as { detail?: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg as string;
  return "Something went wrong. Please try again.";
}

async function request<T>(
  token: string,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...init.headers,
      },
    });
  } catch {
    throw new Error(
      "Cannot reach the server. Please check your connection and try again.",
    );
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseError(data));
  return data as T;
}

function toPayload(input: ExpenseInput) {
  return {
    category: input.category,
    amount: input.amount,
    note: input.note ?? null,
    crop: input.crop ?? null,
    spent_on: input.spentOn ?? null,
  };
}

/** Aggregated totals + breakdown + trend for the tracker dashboard. */
export async function apiGetExpenseSummary(
  token: string,
  months = 6,
): Promise<ExpenseSummary> {
  const body = await request<BackendSummary>(
    token,
    `/expenses/summary?months=${months}`,
    { method: "GET" },
  );
  return {
    currency: body.currency,
    totalAllTime: Number(body.total_all_time),
    totalThisMonth: Number(body.total_this_month),
    totalThisYear: Number(body.total_this_year),
    expenseCount: body.expense_count,
    topCategory: body.top_category,
    byCategory: (body.by_category ?? []).map((c) => ({
      category: c.category,
      total: Number(c.total),
      count: c.count,
    })),
    byMonth: (body.by_month ?? []).map((m) => ({
      month: m.month,
      label: m.label,
      total: Number(m.total),
    })),
    recent: (body.recent ?? []).map(mapExpense),
    categories: body.categories ?? [],
  };
}

/** Full list of the farmer's expenses (newest spend first). */
export async function apiListExpenses(
  token: string,
  opts: { limit?: number; category?: string; crop?: string } = {},
): Promise<Expense[]> {
  const qs = new URLSearchParams();
  if (opts.limit) qs.set("limit", String(opts.limit));
  if (opts.category) qs.set("category", opts.category);
  if (opts.crop) qs.set("crop", opts.crop);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const body = await request<BackendExpense[]>(token, `/expenses${suffix}`, {
    method: "GET",
  });
  return (body ?? []).map(mapExpense);
}

/** Record a new expense. */
export async function apiCreateExpense(
  token: string,
  input: ExpenseInput,
): Promise<Expense> {
  const body = await request<BackendExpense>(token, "/expenses", {
    method: "POST",
    body: JSON.stringify(toPayload(input)),
  });
  return mapExpense(body);
}

/** Edit an existing expense. */
export async function apiUpdateExpense(
  token: string,
  id: string,
  input: ExpenseInput,
): Promise<Expense> {
  const body = await request<BackendExpense>(token, `/expenses/${id}`, {
    method: "PUT",
    body: JSON.stringify(toPayload(input)),
  });
  return mapExpense(body);
}

/** Delete an expense. */
export async function apiDeleteExpense(
  token: string,
  id: string,
): Promise<void> {
  await request<void>(token, `/expenses/${id}`, { method: "DELETE" });
}
