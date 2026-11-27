"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";

import {
  apiDeleteNotification,
  apiGetNotificationPreferences,
  apiListNotifications,
  apiMarkAllNotificationsRead,
  apiMarkNotificationRead,
  type NotificationPreferences,
  NotificationsAuthError,
  type ServerNotification,
  type ServerNotificationKind,
} from "@/lib/notifications-client";
import { getToken } from "@/lib/use-auth";

export type NotificationCategory =
  | "weather"
  | "market"
  | "pest"
  | "irrigation"
  | "finance"
  | "task"
  | "scheme"
  | "community"
  | "system";

export type NotificationTone = "green" | "amber" | "blue" | "rose";

export type NotificationSeverity = "info" | "warning" | "critical";

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  tone: NotificationTone;
  /** ISO timestamp of creation. */
  createdAt: string;
  read: boolean;
  /** Optional deep link opened when the card is clicked. */
  href?: string;
  /** Stable key used to replace an older copy of the same alert. */
  dedupeKey?: string;
  /** "local" = built in the browser, "server" = from the /notifications inbox. */
  source?: "local" | "server";
  severity?: NotificationSeverity;
  /** Hindi copy for server notifications; components pick it by language. */
  hi?: { title: string; message: string };
}

export interface NotifyInput {
  title: string;
  message: string;
  category?: NotificationCategory;
  tone?: NotificationTone;
  href?: string;
  dedupeKey?: string;
  /** Toast lifetime in ms. `0` keeps the toast until it is dismissed. */
  duration?: number;
  /** Set to false to store the notification without popping a toast. */
  toast?: boolean;
}

export type ServerSyncStatus = "idle" | "loading" | "ok" | "error" | "signed-out";

interface NotificationsState {
  /** Merged feed (local + server), newest first. What every UI reads. */
  items: AppNotification[];
  /** Ids of the toasts on screen, newest first. */
  toastIds: string[];
  unreadCount: number;
  /** False until localStorage has been read on the client. */
  ready: boolean;
  serverStatus: ServerSyncStatus;
  /** ISO time of the last successful server sync. */
  lastSyncedAt: string | null;
  serverPrefs: NotificationPreferences | null;
}

const STORAGE_KEY = "ks-notifications";
const SEEN_KEY = "ks-notifications-seen";
const LANG_KEY = "ks-lang";
const CHANGE_EVENT = "ks-notifications-change";
const AUTH_EVENT = "ks-auth-change";
/** Keep the stored history bounded so localStorage never grows forever. */
const MAX_ITEMS = 60;
const MAX_SEEN = 300;
/** Toasts visible at the same time; older ones slide away early. */
const MAX_TOASTS = 4;
export const DEFAULT_TOAST_DURATION = 3500;
/** Server alerts linger a little longer on screen than local nudges. */
const SERVER_TOAST_DURATION = 6000;
/** Poll the server inbox this often while the tab is visible. */
export const SERVER_POLL_MS = 2 * 60 * 1000;
/** A server alert hides a local copy of the same topic for this long. */
const TOPIC_OVERLAP_MS = 36 * 60 * 60 * 1000;
/** On the very first sync, only pop toasts for alerts newer than this. */
const FRESH_MS = 10 * 60 * 1000;

const SERVER_PREFIX = "srv:";

const EMPTY_STATE: NotificationsState = {
  items: [],
  toastIds: [],
  unreadCount: 0,
  ready: false,
  serverStatus: "idle",
  lastSyncedAt: null,
  serverPrefs: null,
};

let state: NotificationsState = EMPTY_STATE;
/** Client-built notifications (persisted in localStorage). */
let localItems: AppNotification[] = [];
/** Notifications from the server inbox (never persisted; re-fetched). */
let serverItems: AppNotification[] = [];
const listeners = new Set<() => void>();

/** Live auto-dismiss timers, keyed by notification id. */
interface ToastTimer {
  handle: ReturnType<typeof setTimeout>;
  /** ms left when paused, otherwise the full duration. */
  remaining: number;
  startedAt: number;
  duration: number;
}
const timers = new Map<string, ToastTimer>();
let paused = false;

function countUnread(items: AppNotification[]) {
  return items.reduce((total, item) => (item.read ? total : total + 1), 0);
}

function emit() {
  listeners.forEach((listener) => listener());
}

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(localItems));
  } catch {
    // Storage can be full or blocked (private mode). Notifications still work
    // for the current session, so this is safe to ignore.
  }
}

// --- Merging local + server ---------------------------------------------------

/** Topic of a client-built alert, comparable with `serverTopic`. */
function localTopic(item: AppNotification): string | null {
  const key = item.dedupeKey;
  if (!key) return null;
  if (key === "weather-rain-48h") return "weather:rain";
  if (key === "irrigation-low-moisture") return "irrigation";
  if (key.startsWith("market-")) return `price:${key.slice("market-".length)}`;
  if (key.startsWith("task-")) return "task";
  return null;
}

/** Topic of a server alert from its dedupe key, e.g. "weather:rain:2026-11-24". */
function serverTopic(key: string | undefined): string | null {
  if (!key) return null;
  const parts = key.split(":");
  if (parts[0] === "weather" || parts[0] === "price") {
    return parts[1] ? `${parts[0]}:${parts[1]}` : parts[0];
  }
  return parts[0] || null;
}

/**
 * Server alerts are richer (bilingual, persistent, synced read state), so when
 * both describe the same thing — rain, a price move, a task — the server copy
 * wins and the local one is hidden (but kept, in case the server copy goes).
 */
function mergeItems(): AppNotification[] {
  const now = Date.now();
  const recentTopics = new Set<string>();
  serverItems.forEach((item) => {
    const topic = serverTopic(item.dedupeKey);
    const created = new Date(item.createdAt).getTime();
    if (topic && !Number.isNaN(created) && now - created < TOPIC_OVERLAP_MS) {
      recentTopics.add(topic);
    }
  });

  const visibleLocal = localItems.filter((item) => {
    const topic = localTopic(item);
    return !topic || !recentTopics.has(topic);
  });

  return [...serverItems, ...visibleLocal].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

function commit(
  next: {
    local?: AppNotification[];
    server?: AppNotification[];
    toastIds?: string[];
    ready?: boolean;
    serverStatus?: ServerSyncStatus;
    lastSyncedAt?: string | null;
    serverPrefs?: NotificationPreferences | null;
  },
  options: { persist?: boolean } = {},
) {
  if (next.local) localItems = next.local;
  if (next.server) serverItems = next.server;
  const items = next.local || next.server ? mergeItems() : state.items;
  state = {
    items,
    toastIds: next.toastIds ?? state.toastIds,
    unreadCount: countUnread(items),
    ready: next.ready ?? state.ready,
    serverStatus: next.serverStatus ?? state.serverStatus,
    lastSyncedAt:
      next.lastSyncedAt !== undefined ? next.lastSyncedAt : state.lastSyncedAt,
    serverPrefs: next.serverPrefs !== undefined ? next.serverPrefs : state.serverPrefs,
  };
  if (options.persist !== false && next.local) persist();
  emit();
}

function parseStored(raw: string | null): AppNotification[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isNotification)
      .filter((n) => n.source !== "server")
      .slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

function isNotification(value: unknown): value is AppNotification {
  if (!value || typeof value !== "object") return false;
  const n = value as Partial<AppNotification>;
  return (
    typeof n.id === "string" &&
    typeof n.title === "string" &&
    typeof n.message === "string" &&
    typeof n.createdAt === "string"
  );
}

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `n_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

// --- "Seen" ids: which server alerts this browser has already popped -----------

let seenIds = new Set<string>();

function loadSeen() {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(SEEN_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      seenIds = new Set(parsed.filter((v): v is string => typeof v === "string"));
    }
  } catch {
    seenIds = new Set();
  }
}

function saveSeen() {
  if (typeof window === "undefined") return;
  try {
    const list = Array.from(seenIds).slice(-MAX_SEEN);
    seenIds = new Set(list);
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(list));
  } catch {
    // Ignore: worst case a toast pops again after a reload.
  }
}

// Hydrate from localStorage as soon as the module loads in the browser, and
// keep other tabs in sync. Mirrors the approach used by use-language.ts.
if (typeof window !== "undefined") {
  localItems = parseStored(window.localStorage.getItem(STORAGE_KEY));
  loadSeen();
  const items = mergeItems();
  state = { ...EMPTY_STATE, items, unreadCount: countUnread(items), ready: true };

  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    commit({ local: parseStored(event.newValue) }, { persist: false });
  });

  // Same-tab broadcast so every hook instance re-syncs immediately.
  window.addEventListener(CHANGE_EVENT, () => emit());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): NotificationsState {
  return state;
}

function getServerSnapshot(): NotificationsState {
  return EMPTY_STATE;
}

function clearTimer(id: string) {
  const timer = timers.get(id);
  if (timer) {
    clearTimeout(timer.handle);
    timers.delete(id);
  }
}

function startTimer(id: string, duration: number) {
  if (duration <= 0) return;
  clearTimer(id);
  const handle = setTimeout(() => {
    timers.delete(id);
    dismissToast(id);
  }, duration);
  timers.set(id, { handle, remaining: duration, startedAt: Date.now(), duration });
}

/** Removes a toast from the on-screen stack. The notification itself stays. */
export function dismissToast(id: string) {
  clearTimer(id);
  if (!state.toastIds.includes(id)) return;
  commit({ toastIds: state.toastIds.filter((toastId) => toastId !== id) });
}

export function dismissAllToasts() {
  state.toastIds.forEach(clearTimer);
  if (state.toastIds.length === 0) return;
  commit({ toastIds: [] });
}

/** Freezes auto-dismiss countdowns, e.g. while the user hovers the stack. */
export function pauseToasts() {
  if (paused) return;
  paused = true;
  timers.forEach((timer, id) => {
    clearTimeout(timer.handle);
    const elapsed = Date.now() - timer.startedAt;
    timers.set(id, { ...timer, remaining: Math.max(0, timer.remaining - elapsed) });
  });
}

export function resumeToasts() {
  if (!paused) return;
  paused = false;
  timers.forEach((timer, id) => {
    const handle = setTimeout(() => {
      timers.delete(id);
      dismissToast(id);
    }, timer.remaining);
    timers.set(id, { ...timer, handle, startedAt: Date.now() });
  });
}

/** Pushes ids onto the toast stack (newest first) and starts their timers. */
function pushToasts(ids: string[], duration: number) {
  if (ids.length === 0) return;
  let toastIds = [...ids, ...state.toastIds.filter((id) => !ids.includes(id))];
  toastIds.slice(MAX_TOASTS).forEach(clearTimer);
  toastIds = toastIds.slice(0, MAX_TOASTS);
  commit({ toastIds });
  ids.forEach((id) => {
    if (toastIds.includes(id)) startTimer(id, duration);
  });
}

/**
 * Adds a notification to the centre and (by default) pops a toast for it.
 * Passing a `dedupeKey` replaces any older copy of the same alert so repeated
 * dashboard visits refresh the entry instead of stacking duplicates.
 */
export function notify(input: NotifyInput): AppNotification {
  const notification: AppNotification = {
    id: createId(),
    title: input.title,
    message: input.message,
    category: input.category ?? "system",
    tone: input.tone ?? "green",
    createdAt: new Date().toISOString(),
    read: false,
    href: input.href,
    dedupeKey: input.dedupeKey,
    source: "local",
  };

  const withoutDuplicate = input.dedupeKey
    ? localItems.filter((item) => item.dedupeKey !== input.dedupeKey)
    : localItems;

  const local = [notification, ...withoutDuplicate].slice(0, MAX_ITEMS);
  commit({ local });

  // A local alert hidden behind a server copy of the same topic shouldn't
  // pop a toast either — the server one already did.
  const visible = state.items.some((item) => item.id === notification.id);
  if (input.toast !== false && visible) {
    pushToasts([notification.id], input.duration ?? DEFAULT_TOAST_DURATION);
  }

  return notification;
}

/**
 * Fires a batch of notifications one after another so the toasts cascade in
 * instead of appearing all at once.
 */
export function notifyMany(inputs: NotifyInput[], staggerMs = 700) {
  inputs.forEach((input, index) => {
    if (index === 0) {
      notify(input);
      return;
    }
    setTimeout(() => notify(input), index * staggerMs);
  });
}

function isServerId(id: string) {
  return id.startsWith(SERVER_PREFIX);
}

function serverIdOf(id: string) {
  return id.slice(SERVER_PREFIX.length);
}

export function markNotificationRead(id: string) {
  if (isServerId(id)) {
    let changed = false;
    const server = serverItems.map((item) => {
      if (item.id !== id || item.read) return item;
      changed = true;
      return { ...item, read: true };
    });
    if (!changed) return;
    commit({ server });
    const token = getToken();
    if (token) {
      // Optimistic; the next poll reconciles if this fails.
      apiMarkNotificationRead(token, serverIdOf(id)).catch(() => undefined);
    }
    return;
  }
  let changed = false;
  const local = localItems.map((item) => {
    if (item.id !== id || item.read) return item;
    changed = true;
    return { ...item, read: true };
  });
  if (changed) commit({ local });
}

export function markAllNotificationsRead() {
  if (state.unreadCount === 0) return;
  const hadServerUnread = serverItems.some((item) => !item.read);
  commit({
    local: localItems.map((item) => ({ ...item, read: true })),
    server: serverItems.map((item) => ({ ...item, read: true })),
  });
  const token = getToken();
  if (token && hadServerUnread) {
    apiMarkAllNotificationsRead(token).catch(() => undefined);
  }
}

export function removeNotification(id: string) {
  clearTimer(id);
  const toastIds = state.toastIds.filter((toastId) => toastId !== id);
  if (isServerId(id)) {
    commit({ server: serverItems.filter((item) => item.id !== id), toastIds });
    const token = getToken();
    if (token) apiDeleteNotification(token, serverIdOf(id)).catch(() => undefined);
    return;
  }
  commit({ local: localItems.filter((item) => item.id !== id), toastIds });
}

export function clearNotifications() {
  dismissAllToasts();
  const toDelete = serverItems.map((item) => serverIdOf(item.id));
  commit({ local: [], server: [] });
  const token = getToken();
  if (token && toDelete.length > 0) {
    Promise.all(toDelete.map((id) => apiDeleteNotification(token, id))).catch(
      () => undefined,
    );
  }
}

export function getNotifications(): AppNotification[] {
  return state.items;
}

/** Returns the live countdown for a toast, used to size the progress bar. */
export function getToastDuration(id: string): number {
  return timers.get(id)?.duration ?? DEFAULT_TOAST_DURATION;
}

// --- Server sync ------------------------------------------------------------------

const KIND_TO_CATEGORY: Record<ServerNotificationKind, NotificationCategory> = {
  weather: "weather",
  pest: "pest",
  price: "market",
  task: "task",
  irrigation: "irrigation",
  scheme: "scheme",
  community: "community",
  system: "system",
};

const KIND_TONE: Record<ServerNotificationKind, NotificationTone> = {
  weather: "blue",
  pest: "rose",
  price: "green",
  task: "green",
  irrigation: "blue",
  scheme: "amber",
  community: "green",
  system: "green",
};

function toneFor(n: ServerNotification): NotificationTone {
  if (n.severity === "critical") return "rose";
  if (n.severity === "warning") return "amber";
  return KIND_TONE[n.kind] ?? "green";
}

function fromServer(n: ServerNotification): AppNotification {
  return {
    id: `${SERVER_PREFIX}${n.id}`,
    title: n.title,
    message: n.body,
    category: KIND_TO_CATEGORY[n.kind] ?? "system",
    tone: toneFor(n),
    createdAt: n.createdAt,
    read: n.isRead,
    href: n.link ?? undefined,
    dedupeKey: n.dedupeKey ?? undefined,
    source: "server",
    severity: n.severity,
    hi:
      n.titleHi || n.bodyHi
        ? { title: n.titleHi || n.title, message: n.bodyHi || n.body }
        : undefined,
  };
}

/** "HH:MM" → minutes after midnight, or null. */
function toMinutes(value: string | null | undefined): number | null {
  if (!value) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** True when `now` (local clock) is inside the quiet window; handles overnight. */
export function isInQuietHours(
  start: string | null | undefined,
  end: string | null | undefined,
  now: Date = new Date(),
): boolean {
  const s = toMinutes(start);
  const e = toMinutes(end);
  if (s === null || e === null || s === e) return false;
  const m = now.getHours() * 60 + now.getMinutes();
  return s < e ? m >= s && m < e : m >= s || m < e;
}

function currentLang(): "en" | "hi" {
  if (typeof window === "undefined") return "en";
  try {
    return window.localStorage.getItem(LANG_KEY) === "hi" ? "hi" : "en";
  } catch {
    return "en";
  }
}

export function browserNotificationsSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

/** Native OS notification for urgent alerts while the app is open (no push server). */
function showNativeNotification(item: AppNotification) {
  if (!browserNotificationsSupported()) return;
  if (window.Notification.permission !== "granted") return;
  const useHi = currentLang() === "hi" && item.hi;
  try {
    const native = new window.Notification(useHi ? item.hi!.title : item.title, {
      body: useHi ? item.hi!.message : item.message,
      tag: item.id,
      icon: "/favicon.ico",
    });
    native.onclick = () => {
      window.focus();
      markNotificationRead(item.id);
      if (item.href) window.location.assign(item.href);
      native.close();
    };
  } catch {
    // Some browsers (e.g. Android Chrome) only allow notifications from a
    // service worker; the in-app toast still shows, so this is safe to skip.
  }
}

let syncing: Promise<void> | null = null;
let syncedOnce = false;
let prefsLoaded = false;

/**
 * Pull the server inbox and merge it into the store. New alerts pop a toast
 * (and, for warning/critical, a native browser notification when enabled),
 * except during the farmer's quiet hours — critical alerts still come through.
 */
export function syncServerNotifications(
  options: { refresh?: boolean; silent?: boolean } = {},
): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (syncing) return syncing;

  const token = getToken();
  if (!token) {
    syncedOnce = false;
    prefsLoaded = false;
    commit({ server: [], serverStatus: "signed-out", serverPrefs: null });
    return Promise.resolve();
  }

  syncing = (async () => {
    // Only show "updating" on the first load or a manual refresh, so the
    // background poll doesn't flicker the status line every two minutes.
    if (!syncedOnce || options.refresh) commit({ serverStatus: "loading" });
    try {
      if (!prefsLoaded) {
        try {
          const prefs = await apiGetNotificationPreferences(token);
          prefsLoaded = true;
          commit({ serverPrefs: prefs });
        } catch (error) {
          if (error instanceof NotificationsAuthError) throw error;
          // Preferences are optional for showing the feed.
        }
      }

      const page = await apiListNotifications(token, {
        pageSize: 50,
        refresh: options.refresh,
      });
      const mapped = page.items.map(fromServer);

      const now = Date.now();
      const fresh = mapped.filter((item) => {
        if (seenIds.has(item.id) || item.read) return false;
        if (syncedOnce) return true;
        // First sync in this browser session: only genuinely new alerts.
        return now - new Date(item.createdAt).getTime() < FRESH_MS;
      });
      mapped.forEach((item) => seenIds.add(item.id));
      saveSeen();

      commit({
        server: mapped,
        serverStatus: "ok",
        lastSyncedAt: new Date().toISOString(),
      });
      syncedOnce = true;

      if (!options.silent && fresh.length > 0) {
        const prefs = state.serverPrefs;
        const quiet = isInQuietHours(prefs?.quietStart, prefs?.quietEnd);
        const toToast = fresh
          .filter((item) => !quiet || item.severity === "critical")
          .slice(0, 3);
        pushToasts(
          toToast.map((item) => item.id),
          SERVER_TOAST_DURATION,
        );
        if (prefs?.browserEnabled) {
          toToast
            .filter((item) => item.severity === "warning" || item.severity === "critical")
            .forEach(showNativeNotification);
        }
      }
    } catch (error) {
      if (error instanceof NotificationsAuthError) {
        commit({ server: [], serverStatus: "signed-out" });
      } else {
        // Keep showing the last good server items while offline.
        commit({ serverStatus: "error" });
      }
    } finally {
      syncing = null;
    }
  })();
  return syncing;
}

/** Store freshly saved preferences so quiet hours / browser alerts apply at once. */
export function setServerPreferences(prefs: NotificationPreferences) {
  prefsLoaded = true;
  commit({ serverPrefs: prefs });
}

let pollers = 0;

/**
 * Keeps the server inbox in sync: once on mount, every ~2 minutes while the
 * tab is visible, when the tab becomes visible again, and on login/logout.
 * Mount it once near the app root (the toaster does); extra mounts are no-ops.
 */
export function useNotificationSync() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    pollers += 1;
    if (pollers > 1) {
      return () => {
        pollers -= 1;
      };
    }

    let lastRun = 0;
    const run = () => {
      lastRun = Date.now();
      void syncServerNotifications();
    };
    run();

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") run();
    }, SERVER_POLL_MS);

    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastRun > 30_000) run();
    };
    const onAuth = () => {
      syncedOnce = false;
      prefsLoaded = false;
      run();
    };

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(AUTH_EVENT, onAuth);
    return () => {
      pollers -= 1;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(AUTH_EVENT, onAuth);
    };
  }, []);
}

/**
 * Shared notification state. Every component that calls this hook reads the
 * same store, so a toast fired from the dashboard instantly updates the topbar
 * bell, the dashboard corner and the notification centre.
 */
export function useNotifications() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toasts = useMemo(
    () =>
      snapshot.toastIds
        .map((id) => snapshot.items.find((item) => item.id === id))
        .filter((item): item is AppNotification => Boolean(item)),
    [snapshot],
  );

  const latest = useCallback(
    (count: number) => snapshot.items.slice(0, count),
    [snapshot],
  );

  const refreshServer = useCallback(
    (refresh = true) => syncServerNotifications({ refresh }),
    [],
  );

  return {
    notifications: snapshot.items,
    unreadCount: snapshot.unreadCount,
    ready: snapshot.ready,
    toasts,
    latest,
    serverStatus: snapshot.serverStatus,
    lastSyncedAt: snapshot.lastSyncedAt,
    serverPrefs: snapshot.serverPrefs,
    refreshServer,
    notify,
    notifyMany,
    dismissToast,
    dismissAllToasts,
    pauseToasts,
    resumeToasts,
    markRead: markNotificationRead,
    markAllRead: markAllNotificationsRead,
    remove: removeNotification,
    clearAll: clearNotifications,
  };
}
