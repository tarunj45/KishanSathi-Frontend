"use client";

/**
 * Client for the FastAPI notification inbox (`/notifications`). Mirrors the
 * conventions in `expense-client.ts`: talks to NEXT_PUBLIC_API_BASE_URL, maps
 * snake_case backend fields to camelCase, and attaches the bearer token.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export type ServerNotificationKind =
  | "weather"
  | "pest"
  | "price"
  | "task"
  | "irrigation"
  | "scheme"
  | "community"
  | "system";

export type ServerNotificationSeverity = "info" | "warning" | "critical";

export const SERVER_NOTIFICATION_KINDS: ServerNotificationKind[] = [
  "weather",
  "pest",
  "price",
  "task",
  "irrigation",
  "scheme",
  "community",
  "system",
];

export interface ServerNotification {
  id: string;
  kind: ServerNotificationKind;
  severity: ServerNotificationSeverity;
  title: string;
  body: string;
  titleHi: string | null;
  bodyHi: string | null;
  link: string | null;
  isRead: boolean;
  readAt: string | null;
  dedupeKey: string | null;
  createdAt: string;
  expiresAt: string | null;
}

export interface ServerNotificationPage {
  items: ServerNotification[];
  unreadCount: number;
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
  generated: boolean;
  lastGeneratedAt: string | null;
}

export interface PriceAlert {
  crop: string;
  above: number | null;
  below: number | null;
}

export interface NotificationPreferences {
  enabledKinds: ServerNotificationKind[];
  priceAlerts: PriceAlert[];
  quietStart: string | null;
  quietEnd: string | null;
  browserEnabled: boolean;
  lastGeneratedAt: string | null;
  availableKinds: ServerNotificationKind[];
  priceCrops: string[];
}

export type NotificationPreferencesInput = Pick<
  NotificationPreferences,
  "enabledKinds" | "priceAlerts" | "quietStart" | "quietEnd" | "browserEnabled"
>;

/** Thrown on 401 so the poller can stop instead of retrying a dead token. */
export class NotificationsAuthError extends Error {}

// --- Backend (snake_case) shapes -------------------------------------------

interface BackendNotification {
  id: string;
  kind: ServerNotificationKind;
  severity: ServerNotificationSeverity;
  title: string;
  body: string;
  title_hi: string | null;
  body_hi: string | null;
  link: string | null;
  is_read: boolean;
  read_at: string | null;
  dedupe_key: string | null;
  created_at: string;
  expires_at: string | null;
}

interface BackendPage {
  items: BackendNotification[];
  unread_count: number;
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
  generated: boolean;
  last_generated_at: string | null;
}

interface BackendPreferences {
  enabled_kinds: ServerNotificationKind[];
  price_alerts: { crop: string; above: number | null; below: number | null }[];
  quiet_start: string | null;
  quiet_end: string | null;
  browser_enabled: boolean;
  last_generated_at: string | null;
  available_kinds: ServerNotificationKind[];
  price_crops: string[];
}

function mapNotification(n: BackendNotification): ServerNotification {
  return {
    id: n.id,
    kind: n.kind,
    severity: n.severity,
    title: n.title,
    body: n.body,
    titleHi: n.title_hi,
    bodyHi: n.body_hi,
    link: n.link,
    isRead: n.is_read,
    readAt: n.read_at,
    dedupeKey: n.dedupe_key,
    createdAt: n.created_at,
    expiresAt: n.expires_at,
  };
}

function mapPreferences(p: BackendPreferences): NotificationPreferences {
  return {
    enabledKinds: p.enabled_kinds ?? [],
    priceAlerts: (p.price_alerts ?? []).map((a) => ({
      crop: a.crop,
      above: a.above ?? null,
      below: a.below ?? null,
    })),
    quietStart: p.quiet_start,
    quietEnd: p.quiet_end,
    browserEnabled: Boolean(p.browser_enabled),
    lastGeneratedAt: p.last_generated_at,
    availableKinds: p.available_kinds ?? SERVER_NOTIFICATION_KINDS,
    priceCrops: p.price_crops ?? [],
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
  if (res.status === 401) throw new NotificationsAuthError(parseError(data));
  if (!res.ok) throw new Error(parseError(data));
  return data as T;
}

/** One page of the inbox. Also lazily runs the server's alert rules. */
export async function apiListNotifications(
  token: string,
  opts: { page?: number; pageSize?: number; unreadOnly?: boolean; refresh?: boolean } = {},
): Promise<ServerNotificationPage> {
  const qs = new URLSearchParams();
  qs.set("page", String(opts.page ?? 1));
  qs.set("page_size", String(opts.pageSize ?? 50));
  if (opts.unreadOnly) qs.set("unread_only", "true");
  if (opts.refresh) qs.set("refresh", "true");
  const body = await request<BackendPage>(token, `/notifications?${qs.toString()}`, {
    method: "GET",
  });
  return {
    items: (body.items ?? []).map(mapNotification),
    unreadCount: body.unread_count ?? 0,
    total: body.total ?? 0,
    page: body.page ?? 1,
    pageSize: body.page_size ?? 50,
    hasMore: Boolean(body.has_more),
    generated: Boolean(body.generated),
    lastGeneratedAt: body.last_generated_at ?? null,
  };
}

export async function apiUnreadCount(token: string): Promise<number> {
  const body = await request<{ unread_count: number }>(
    token,
    "/notifications/unread-count",
    { method: "GET" },
  );
  return body.unread_count ?? 0;
}

export async function apiMarkNotificationRead(
  token: string,
  id: string,
): Promise<ServerNotification> {
  const body = await request<BackendNotification>(
    token,
    `/notifications/${id}/read`,
    { method: "POST" },
  );
  return mapNotification(body);
}

export async function apiMarkAllNotificationsRead(token: string): Promise<number> {
  const body = await request<{ updated: number }>(token, "/notifications/read-all", {
    method: "POST",
  });
  return body.updated ?? 0;
}

export async function apiDeleteNotification(token: string, id: string): Promise<void> {
  await request<void>(token, `/notifications/${id}`, { method: "DELETE" });
}

export async function apiGetNotificationPreferences(
  token: string,
): Promise<NotificationPreferences> {
  const body = await request<BackendPreferences>(token, "/notifications/preferences", {
    method: "GET",
  });
  return mapPreferences(body);
}

export async function apiSaveNotificationPreferences(
  token: string,
  input: NotificationPreferencesInput,
): Promise<NotificationPreferences> {
  const body = await request<BackendPreferences>(token, "/notifications/preferences", {
    method: "PUT",
    body: JSON.stringify({
      enabled_kinds: input.enabledKinds,
      price_alerts: input.priceAlerts.map((a) => ({
        crop: a.crop,
        above: a.above,
        below: a.below,
      })),
      quiet_start: input.quietStart,
      quiet_end: input.quietEnd,
      browser_enabled: input.browserEnabled,
    }),
  });
  return mapPreferences(body);
}

/** Creates a sample notification on the server (demo button). */
export async function apiSendTestNotification(
  token: string,
  opts: { kind?: ServerNotificationKind; severity?: ServerNotificationSeverity } = {},
): Promise<ServerNotification> {
  const body = await request<BackendNotification>(token, "/notifications/test", {
    method: "POST",
    body: JSON.stringify({
      kind: opts.kind ?? "system",
      severity: opts.severity ?? "info",
    }),
  });
  return mapNotification(body);
}
