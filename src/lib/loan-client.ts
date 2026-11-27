"use client";

/**
 * Client for the FastAPI Loan & EMI calculator endpoints (KCC aware).
 * Mirrors the conventions in `expense-client.ts`: talks to
 * NEXT_PUBLIC_API_BASE_URL, maps snake_case backend fields to camelCase, and
 * attaches the bearer token on every call.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export type LoanType = "emi" | "kcc" | "seasonal";
export type LenderType = "bank" | "cooperative" | "nbfc" | "other";

export const LOAN_TYPES: LoanType[] = ["emi", "kcc", "seasonal"];
export const LENDER_TYPES: LenderType[] = ["bank", "cooperative", "nbfc", "other"];

export interface LoanTermsInput {
  loanType: LoanType;
  principal: number;
  annualRate: number;
  tenureMonths: number;
  startDate?: string | null;
  harvestMonths: number[];
  kccRate?: number;
  kccIncentive?: number;
  kccLimit?: number;
  promptRepayment?: boolean;
}

export interface ScheduleRow {
  period: number;
  date: string;
  openingBalance: number;
  interest: number;
  principal: number;
  payment: number;
  closingBalance: number;
  isPayment: boolean;
  cumulativePrincipal: number;
  cumulativeInterest: number;
}

export interface LoanTotals {
  totalInterest: number;
  totalPaid: number;
  paymentsCount: number;
  firstPaymentDate: string | null;
  lastPaymentDate: string | null;
  largestPayment: number;
  effectiveAnnualRate: number;
}

export interface ComparisonItem {
  loanType: LoanType;
  totalInterest: number;
  totalPaid: number;
  paymentsCount: number;
  largestPayment: number;
  effectiveAnnualRate: number;
  noteEn: string;
  noteHi: string;
  available: boolean;
}

export interface CalculateResult {
  loanType: LoanType;
  principal: number;
  annualRate: number;
  tenureMonths: number;
  startDate: string;
  harvestMonths: number[];
  schedule: ScheduleRow[];
  totals: LoanTotals;
  comparison: ComparisonItem[];
  cheapest: LoanType | null;
  notesEn: string[];
  notesHi: string[];
}

export interface LoanPlanInput {
  name: string;
  lenderType: LenderType;
  lenderName?: string | null;
  loanType: LoanType;
  principal: number;
  annualRate: number;
  tenureMonths: number;
  startDate: string;
  harvestMonths: number[];
  promptRepayment: boolean;
  notes?: string | null;
}

export interface LoanPlan extends LoanPlanInput {
  id: string;
  createdAt: string;
  endDate: string | null;
  outstanding: number;
  nextDueDate: string | null;
  nextDueAmount: number;
  totalInterest: number;
  totalPaid: number;
  paidSoFar: number;
  isClosed: boolean;
}

export interface UpcomingDue {
  planId: string;
  planName: string;
  loanType: LoanType;
  date: string;
  amount: number;
}

export interface LoanSummary {
  plansCount: number;
  activeCount: number;
  totalPrincipal: number;
  totalOutstanding: number;
  totalInterest: number;
  remainingInterest: number;
  nextDueDate: string | null;
  nextDueAmount: number;
  upcoming: UpcomingDue[];
}

// --- Backend (snake_case) shapes -------------------------------------------

interface BackendRow {
  period: number;
  date: string;
  opening_balance: number;
  interest: number;
  principal: number;
  payment: number;
  closing_balance: number;
  is_payment: boolean;
  cumulative_principal: number;
  cumulative_interest: number;
}

interface BackendTotals {
  total_interest: number;
  total_paid: number;
  payments_count: number;
  first_payment_date: string | null;
  last_payment_date: string | null;
  largest_payment: number;
  effective_annual_rate: number;
}

interface BackendComparison {
  loan_type: LoanType;
  total_interest: number;
  total_paid: number;
  payments_count: number;
  largest_payment: number;
  effective_annual_rate: number;
  note_en: string;
  note_hi: string;
  available: boolean;
}

interface BackendCalc {
  loan_type: LoanType;
  principal: number;
  annual_rate: number;
  tenure_months: number;
  start_date: string;
  harvest_months: number[];
  schedule: BackendRow[];
  totals: BackendTotals;
  comparison: BackendComparison[];
  cheapest: LoanType | null;
  notes_en: string[];
  notes_hi: string[];
}

interface BackendPlan {
  id: string;
  name: string;
  lender_type: LenderType;
  lender_name: string | null;
  loan_type: LoanType;
  principal: number;
  annual_rate: number;
  tenure_months: number;
  start_date: string;
  harvest_months: number[];
  prompt_repayment: boolean;
  notes: string | null;
  created_at: string;
  end_date: string | null;
  outstanding: number;
  next_due_date: string | null;
  next_due_amount: number;
  total_interest: number;
  total_paid: number;
  paid_so_far: number;
  is_closed: boolean;
}

interface BackendSummary {
  plans_count: number;
  active_count: number;
  total_principal: number;
  total_outstanding: number;
  total_interest: number;
  remaining_interest: number;
  next_due_date: string | null;
  next_due_amount: number;
  upcoming: {
    plan_id: string;
    plan_name: string;
    loan_type: LoanType;
    date: string;
    amount: number;
  }[];
}

const mapRow = (r: BackendRow): ScheduleRow => ({
  period: r.period,
  date: r.date,
  openingBalance: Number(r.opening_balance),
  interest: Number(r.interest),
  principal: Number(r.principal),
  payment: Number(r.payment),
  closingBalance: Number(r.closing_balance),
  isPayment: r.is_payment,
  cumulativePrincipal: Number(r.cumulative_principal),
  cumulativeInterest: Number(r.cumulative_interest),
});

const mapTotals = (t: BackendTotals): LoanTotals => ({
  totalInterest: Number(t.total_interest),
  totalPaid: Number(t.total_paid),
  paymentsCount: t.payments_count,
  firstPaymentDate: t.first_payment_date,
  lastPaymentDate: t.last_payment_date,
  largestPayment: Number(t.largest_payment),
  effectiveAnnualRate: Number(t.effective_annual_rate),
});

const mapPlan = (p: BackendPlan): LoanPlan => ({
  id: p.id,
  name: p.name,
  lenderType: p.lender_type,
  lenderName: p.lender_name,
  loanType: p.loan_type,
  principal: Number(p.principal),
  annualRate: Number(p.annual_rate),
  tenureMonths: p.tenure_months,
  startDate: p.start_date,
  harvestMonths: p.harvest_months ?? [],
  promptRepayment: p.prompt_repayment,
  notes: p.notes,
  createdAt: p.created_at,
  endDate: p.end_date,
  outstanding: Number(p.outstanding),
  nextDueDate: p.next_due_date,
  nextDueAmount: Number(p.next_due_amount),
  totalInterest: Number(p.total_interest),
  totalPaid: Number(p.total_paid),
  paidSoFar: Number(p.paid_so_far),
  isClosed: p.is_closed,
});

function parseError(data: unknown): string {
  const detail = (data as { detail?: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg)
    return String(detail[0].msg).replace(/^Value error, /, "");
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

function termsPayload(t: LoanTermsInput) {
  return {
    loan_type: t.loanType,
    principal: t.principal,
    annual_rate: t.annualRate,
    tenure_months: t.tenureMonths,
    start_date: t.startDate || null,
    harvest_months: t.harvestMonths,
    ...(t.kccRate !== undefined ? { kcc_rate: t.kccRate } : {}),
    ...(t.kccIncentive !== undefined ? { kcc_incentive: t.kccIncentive } : {}),
    ...(t.kccLimit !== undefined ? { kcc_limit: t.kccLimit } : {}),
    ...(t.promptRepayment !== undefined
      ? { prompt_repayment: t.promptRepayment }
      : {}),
  };
}

function planPayload(p: LoanPlanInput) {
  return {
    name: p.name,
    lender_type: p.lenderType,
    lender_name: p.lenderName || null,
    loan_type: p.loanType,
    principal: p.principal,
    annual_rate: p.annualRate,
    tenure_months: p.tenureMonths,
    start_date: p.startDate,
    harvest_months: p.harvestMonths,
    prompt_repayment: p.promptRepayment,
    notes: p.notes || null,
  };
}

/** Schedule + totals + EMI/KCC/seasonal comparison (nothing is saved). */
export async function apiCalculateLoan(
  token: string,
  terms: LoanTermsInput,
): Promise<CalculateResult> {
  const b = await request<BackendCalc>(token, "/loans/calculate", {
    method: "POST",
    body: JSON.stringify(termsPayload(terms)),
  });
  return {
    loanType: b.loan_type,
    principal: Number(b.principal),
    annualRate: Number(b.annual_rate),
    tenureMonths: b.tenure_months,
    startDate: b.start_date,
    harvestMonths: b.harvest_months ?? [],
    schedule: (b.schedule ?? []).map(mapRow),
    totals: mapTotals(b.totals),
    comparison: (b.comparison ?? []).map((c) => ({
      loanType: c.loan_type,
      totalInterest: Number(c.total_interest),
      totalPaid: Number(c.total_paid),
      paymentsCount: c.payments_count,
      largestPayment: Number(c.largest_payment),
      effectiveAnnualRate: Number(c.effective_annual_rate),
      noteEn: c.note_en,
      noteHi: c.note_hi,
      available: c.available,
    })),
    cheapest: b.cheapest,
    notesEn: b.notes_en ?? [],
    notesHi: b.notes_hi ?? [],
  };
}

/** Saved loans with live outstanding / next-due figures. */
export async function apiListLoanPlans(token: string): Promise<LoanPlan[]> {
  const body = await request<BackendPlan[]>(token, "/loans/plans");
  return (body ?? []).map(mapPlan);
}

/** Save a new loan plan. */
export async function apiCreateLoanPlan(
  token: string,
  input: LoanPlanInput,
): Promise<LoanPlan> {
  const body = await request<BackendPlan>(token, "/loans/plans", {
    method: "POST",
    body: JSON.stringify(planPayload(input)),
  });
  return mapPlan(body);
}

/** Replace a saved plan's terms. */
export async function apiUpdateLoanPlan(
  token: string,
  id: string,
  input: LoanPlanInput,
): Promise<LoanPlan> {
  const body = await request<BackendPlan>(token, `/loans/plans/${id}`, {
    method: "PUT",
    body: JSON.stringify(planPayload(input)),
  });
  return mapPlan(body);
}

/** Delete a saved plan. */
export async function apiDeleteLoanPlan(token: string, id: string): Promise<void> {
  await request<void>(token, `/loans/plans/${id}`, { method: "DELETE" });
}

/** Month-by-month schedule for a saved plan. */
export async function apiGetPlanSchedule(
  token: string,
  id: string,
): Promise<{ plan: LoanPlan; schedule: ScheduleRow[]; totals: LoanTotals }> {
  const b = await request<{
    plan: BackendPlan;
    schedule: BackendRow[];
    totals: BackendTotals;
  }>(token, `/loans/plans/${id}/schedule`);
  return {
    plan: mapPlan(b.plan),
    schedule: (b.schedule ?? []).map(mapRow),
    totals: mapTotals(b.totals),
  };
}

/** Totals across all saved plans + next due date. */
export async function apiGetLoanSummary(token: string): Promise<LoanSummary> {
  const b = await request<BackendSummary>(token, "/loans/summary");
  return {
    plansCount: b.plans_count,
    activeCount: b.active_count,
    totalPrincipal: Number(b.total_principal),
    totalOutstanding: Number(b.total_outstanding),
    totalInterest: Number(b.total_interest),
    remainingInterest: Number(b.remaining_interest),
    nextDueDate: b.next_due_date,
    nextDueAmount: Number(b.next_due_amount),
    upcoming: (b.upcoming ?? []).map((u) => ({
      planId: u.plan_id,
      planName: u.plan_name,
      loanType: u.loan_type,
      date: u.date,
      amount: Number(u.amount),
    })),
  };
}
