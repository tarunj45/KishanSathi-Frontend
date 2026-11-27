"use client";

/**
 * Client for the FastAPI Government Schemes & Subsidy Finder endpoints.
 * Mirrors the conventions in `expense-client.ts`: talks to
 * NEXT_PUBLIC_API_BASE_URL, maps snake_case backend fields to camelCase, and
 * attaches the bearer token on every call.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export type EligibilityStatus =
  | "eligible"
  | "likely"
  | "need_info"
  | "not_eligible";

export type ApplicationStatus =
  | "saved"
  | "applied"
  | "under_review"
  | "approved"
  | "rejected"
  | "received";

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  "saved",
  "applied",
  "under_review",
  "approved",
  "rejected",
  "received",
];

export interface SchemeCategory {
  key: string;
  en: string;
  hi: string;
  count: number;
}

export interface SchemeSummary {
  key: string;
  nameEn: string;
  nameHi: string;
  ministry: string;
  category: string;
  shortBenefitEn: string;
  shortBenefitHi: string;
  website: string;
  helpline: string;
  stateImplemented: boolean;
}

export interface SchemeDetail extends SchemeSummary {
  launched: number | null;
  benefitsEn: string[];
  benefitsHi: string[];
  documentsEn: string[];
  documentsHi: string[];
  stepsEn: string[];
  stepsHi: string[];
  eligibilityEn: string[];
  eligibilityHi: string[];
  tags: string[];
  disclaimerEn: string;
  disclaimerHi: string;
}

export interface RuleCheck {
  rule: string;
  outcome: "pass" | "fail" | "unknown" | "caution" | "info";
  reasonEn: string;
  reasonHi: string;
}

export interface SchemeEligibility {
  scheme: SchemeSummary;
  status: EligibilityStatus;
  score: number;
  checks: RuleCheck[];
  missingInfo: string[];
  applicationStatus: ApplicationStatus | null;
  applicationId: string | null;
}

export interface ProfileUsed {
  hasProfile: boolean;
  state: string | null;
  district: string | null;
  landSizeAcres: number | null;
  crops: string[];
  irrigationSource: string | null;
}

export interface EligibilityResult {
  profile: ProfileUsed;
  counts: Record<EligibilityStatus, number>;
  qualifying: number;
  results: SchemeEligibility[];
  missingProfileFields: string[];
  disclaimerEn: string;
  disclaimerHi: string;
}

/** Extra facts the farmer can add; all optional, profile fills the rest. */
export interface EligibilityOverrides {
  age?: number | null;
  gender?: "male" | "female" | "other" | null;
  socialCategory?: "general" | "obc" | "sc" | "st" | null;
  ownsLand?: boolean | null;
  incomeTaxpayer?: boolean | null;
  govtEmployee?: boolean | null;
  otherPension?: boolean | null;
}

export interface StatusEvent {
  status: string;
  at: string;
}

export interface SchemeApplication {
  id: string;
  schemeKey: string;
  schemeNameEn: string;
  schemeNameHi: string;
  category: string;
  website: string;
  status: ApplicationStatus;
  appliedOn: string | null;
  referenceNumber: string | null;
  amountReceived: number;
  notes: string | null;
  nextFollowUp: string | null;
  statusHistory: StatusEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationInput {
  status?: ApplicationStatus;
  appliedOn?: string | null;
  referenceNumber?: string | null;
  amountReceived?: number;
  notes?: string | null;
  nextFollowUp?: string | null;
}

export interface FollowUp {
  applicationId: string;
  schemeKey: string;
  schemeNameEn: string;
  schemeNameHi: string;
  date: string;
  overdue: boolean;
}

export interface ApplicationSummary {
  total: number;
  byStatus: Record<ApplicationStatus, number>;
  totalReceived: number;
  active: number;
  upcomingFollowUps: FollowUp[];
  overdueFollowUps: number;
}

// --- Backend (snake_case) shapes -------------------------------------------

interface BackendSummary {
  key: string;
  name_en: string;
  name_hi: string;
  ministry: string;
  category: string;
  short_benefit_en: string;
  short_benefit_hi: string;
  website: string;
  helpline: string;
  state_implemented: boolean;
}

interface BackendDetail extends BackendSummary {
  launched: number | null;
  benefits_en: string[];
  benefits_hi: string[];
  documents_en: string[];
  documents_hi: string[];
  steps_en: string[];
  steps_hi: string[];
  eligibility_en: string[];
  eligibility_hi: string[];
  tags: string[];
  disclaimer_en: string;
  disclaimer_hi: string;
}

interface BackendEligibility {
  scheme: BackendSummary;
  status: EligibilityStatus;
  score: number;
  checks: {
    rule: string;
    outcome: RuleCheck["outcome"];
    reason_en: string;
    reason_hi: string;
  }[];
  missing_info: string[];
  application_status: ApplicationStatus | null;
  application_id: string | null;
}

interface BackendEligibilityResponse {
  profile: {
    has_profile: boolean;
    state: string | null;
    district: string | null;
    land_size_acres: number | null;
    crops: string[];
    irrigation_source: string | null;
  };
  counts: Record<EligibilityStatus, number>;
  qualifying: number;
  results: BackendEligibility[];
  missing_profile_fields: string[];
  disclaimer_en: string;
  disclaimer_hi: string;
}

interface BackendApplication {
  id: string;
  scheme_key: string;
  scheme_name_en: string;
  scheme_name_hi: string;
  category: string;
  website: string;
  status: ApplicationStatus;
  applied_on: string | null;
  reference_number: string | null;
  amount_received: number;
  notes: string | null;
  next_follow_up: string | null;
  status_history: StatusEvent[];
  created_at: string;
  updated_at: string;
}

interface BackendAppSummary {
  total: number;
  by_status: Record<ApplicationStatus, number>;
  total_received: number;
  active: number;
  upcoming_follow_ups: {
    application_id: string;
    scheme_key: string;
    scheme_name_en: string;
    scheme_name_hi: string;
    date: string;
    overdue: boolean;
  }[];
  overdue_follow_ups: number;
}

function mapSummary(s: BackendSummary): SchemeSummary {
  return {
    key: s.key,
    nameEn: s.name_en,
    nameHi: s.name_hi,
    ministry: s.ministry,
    category: s.category,
    shortBenefitEn: s.short_benefit_en,
    shortBenefitHi: s.short_benefit_hi,
    website: s.website,
    helpline: s.helpline,
    stateImplemented: Boolean(s.state_implemented),
  };
}

function mapDetail(d: BackendDetail): SchemeDetail {
  return {
    ...mapSummary(d),
    launched: d.launched ?? null,
    benefitsEn: d.benefits_en ?? [],
    benefitsHi: d.benefits_hi ?? [],
    documentsEn: d.documents_en ?? [],
    documentsHi: d.documents_hi ?? [],
    stepsEn: d.steps_en ?? [],
    stepsHi: d.steps_hi ?? [],
    eligibilityEn: d.eligibility_en ?? [],
    eligibilityHi: d.eligibility_hi ?? [],
    tags: d.tags ?? [],
    disclaimerEn: d.disclaimer_en,
    disclaimerHi: d.disclaimer_hi,
  };
}

function mapApplication(a: BackendApplication): SchemeApplication {
  return {
    id: a.id,
    schemeKey: a.scheme_key,
    schemeNameEn: a.scheme_name_en,
    schemeNameHi: a.scheme_name_hi,
    category: a.category,
    website: a.website,
    status: a.status,
    appliedOn: a.applied_on,
    referenceNumber: a.reference_number,
    amountReceived: Number(a.amount_received ?? 0),
    notes: a.notes,
    nextFollowUp: a.next_follow_up,
    statusHistory: a.status_history ?? [],
    createdAt: a.created_at,
    updatedAt: a.updated_at,
  };
}

function parseError(data: unknown): string {
  const detail = (data as { detail?: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg as string;
  return "Something went wrong. Please try again.";
}

async function request<T>(
  token: string | null,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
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

function appPayload(input: ApplicationInput) {
  const out: Record<string, unknown> = {};
  if (input.status !== undefined) out.status = input.status;
  if (input.appliedOn !== undefined) out.applied_on = input.appliedOn || null;
  if (input.referenceNumber !== undefined)
    out.reference_number = input.referenceNumber || null;
  if (input.amountReceived !== undefined)
    out.amount_received = input.amountReceived;
  if (input.notes !== undefined) out.notes = input.notes || null;
  if (input.nextFollowUp !== undefined)
    out.next_follow_up = input.nextFollowUp || null;
  return out;
}

/** Scheme categories with counts. */
export async function apiGetSchemeCategories(
  token: string | null,
): Promise<SchemeCategory[]> {
  return (await request<SchemeCategory[]>(token, "/schemes/categories")) ?? [];
}

/** Catalogue search (name, benefit, tags) with optional category. */
export async function apiListSchemes(
  token: string | null,
  opts: { q?: string; category?: string } = {},
): Promise<SchemeSummary[]> {
  const qs = new URLSearchParams();
  if (opts.q) qs.set("q", opts.q);
  if (opts.category) qs.set("category", opts.category);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const body = await request<BackendSummary[]>(token, `/schemes${suffix}`);
  return (body ?? []).map(mapSummary);
}

/** Full scheme detail (benefits, documents, steps, links). */
export async function apiGetScheme(
  token: string | null,
  key: string,
): Promise<SchemeDetail> {
  const body = await request<BackendDetail>(
    token,
    `/schemes/${encodeURIComponent(key)}`,
  );
  return mapDetail(body);
}

/** Evaluate every scheme against the farm profile + optional overrides. */
export async function apiCheckEligibility(
  token: string,
  overrides: EligibilityOverrides = {},
): Promise<EligibilityResult> {
  const qs = new URLSearchParams();
  const set = (k: string, v: unknown) => {
    if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
  };
  set("age", overrides.age);
  set("gender", overrides.gender);
  set("social_category", overrides.socialCategory);
  set("owns_land", overrides.ownsLand);
  set("income_taxpayer", overrides.incomeTaxpayer);
  set("govt_employee", overrides.govtEmployee);
  set("other_pension", overrides.otherPension);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const b = await request<BackendEligibilityResponse>(
    token,
    `/schemes/eligibility${suffix}`,
  );
  return {
    profile: {
      hasProfile: b.profile.has_profile,
      state: b.profile.state,
      district: b.profile.district,
      landSizeAcres:
        b.profile.land_size_acres === null
          ? null
          : Number(b.profile.land_size_acres),
      crops: b.profile.crops ?? [],
      irrigationSource: b.profile.irrigation_source,
    },
    counts: b.counts,
    qualifying: b.qualifying,
    results: (b.results ?? []).map((e) => ({
      scheme: mapSummary(e.scheme),
      status: e.status,
      score: e.score,
      checks: (e.checks ?? []).map((c) => ({
        rule: c.rule,
        outcome: c.outcome,
        reasonEn: c.reason_en,
        reasonHi: c.reason_hi,
      })),
      missingInfo: e.missing_info ?? [],
      applicationStatus: e.application_status,
      applicationId: e.application_id,
    })),
    missingProfileFields: b.missing_profile_fields ?? [],
    disclaimerEn: b.disclaimer_en,
    disclaimerHi: b.disclaimer_hi,
  };
}

/** The farmer's tracked schemes. */
export async function apiListApplications(
  token: string,
): Promise<SchemeApplication[]> {
  const body = await request<BackendApplication[]>(
    token,
    "/schemes/applications",
  );
  return (body ?? []).map(mapApplication);
}

/** Counts by status, money received, follow-up queue. */
export async function apiGetApplicationSummary(
  token: string,
): Promise<ApplicationSummary> {
  const b = await request<BackendAppSummary>(
    token,
    "/schemes/applications/summary",
  );
  return {
    total: b.total,
    byStatus: b.by_status,
    totalReceived: Number(b.total_received ?? 0),
    active: b.active,
    upcomingFollowUps: (b.upcoming_follow_ups ?? []).map((f) => ({
      applicationId: f.application_id,
      schemeKey: f.scheme_key,
      schemeNameEn: f.scheme_name_en,
      schemeNameHi: f.scheme_name_hi,
      date: f.date,
      overdue: f.overdue,
    })),
    overdueFollowUps: b.overdue_follow_ups,
  };
}

/** Start tracking a scheme. */
export async function apiCreateApplication(
  token: string,
  schemeKey: string,
  input: ApplicationInput = {},
): Promise<SchemeApplication> {
  const body = await request<BackendApplication>(
    token,
    "/schemes/applications",
    {
      method: "POST",
      body: JSON.stringify({ scheme_key: schemeKey, ...appPayload(input) }),
    },
  );
  return mapApplication(body);
}

/** Update status / details of a tracked scheme (partial). */
export async function apiUpdateApplication(
  token: string,
  id: string,
  input: ApplicationInput,
): Promise<SchemeApplication> {
  const body = await request<BackendApplication>(
    token,
    `/schemes/applications/${id}`,
    { method: "PUT", body: JSON.stringify(appPayload(input)) },
  );
  return mapApplication(body);
}

/** Stop tracking a scheme. */
export async function apiDeleteApplication(
  token: string,
  id: string,
): Promise<void> {
  await request<void>(token, `/schemes/applications/${id}`, {
    method: "DELETE",
  });
}
