"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BellRing,
  CheckCheck,
  CloudOff,
  FlaskConical,
  Inbox,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { NotificationPreferencesPanel } from "@/components/notifications/notification-preferences";
import {
  formatRelativeTime,
  notificationCategoryLabels,
  notificationIcons,
  notificationSeverityBadge,
  notificationSeverityLabels,
  notificationText,
  notificationToneChip,
} from "@/lib/notification-format";
import { apiSendTestNotification } from "@/lib/notifications-client";
import { getToken } from "@/lib/use-auth";
import { useLanguage } from "@/lib/use-language";
import {
  type NotificationCategory,
  useNotifications,
} from "@/lib/use-notifications";
import { cn } from "@/lib/utils";

type Filter = "all" | "unread" | NotificationCategory;

const filterOrder: Filter[] = [
  "all",
  "unread",
  "weather",
  "market",
  "pest",
  "irrigation",
  "task",
  "community",
  "scheme",
  "finance",
  "system",
];

const centerStrings = {
  en: {
    eyebrow: "Notifications",
    title: "Your alert history",
    subtitle:
      "Every weather, market, pest, irrigation, task and community alert we have sent you, newest first.",
    all: "All",
    unread: "Unread",
    markAll: "Mark all read",
    markOne: "Mark read",
    clearAll: "Clear all",
    emptyTitle: "Nothing here yet",
    emptyBody:
      "Alerts for your farm are checked automatically every few minutes. You can also open the dashboard for the latest advisories.",
    emptyFilterTitle: "No matching notifications",
    emptyFilterBody: "Try a different filter to see more.",
    goDashboard: "Go to dashboard",
    remove: "Remove notification",
    open: "Open",
    unreadCount: (n: number) => `${n} unread`,
    allRead: "All caught up",
    refresh: "Check for new alerts",
    refreshing: "Checking…",
    sendTest: "Send test alert",
    testSent: "Test alert sent — watch the bell.",
    testFailed: "Could not send the test alert.",
    synced: (when: string) => `Farm alerts updated ${when}`,
    syncing: "Updating farm alerts…",
    syncError: "Offline — showing saved alerts. We'll retry automatically.",
    signedOut: "Log in to receive weather, pest and price alerts.",
  },
  hi: {
    eyebrow: "सूचनाएँ",
    title: "आपकी चेतावनियों का इतिहास",
    subtitle:
      "मौसम, बाज़ार, कीट, सिंचाई, काम और समुदाय से जुड़ी सभी चेतावनियाँ — सबसे नई पहले।",
    all: "सभी",
    unread: "अपठित",
    markAll: "सभी पढ़ी हुई करें",
    markOne: "पढ़ी हुई",
    clearAll: "सब हटाएँ",
    emptyTitle: "अभी कुछ नहीं है",
    emptyBody:
      "आपके खेत की चेतावनियाँ हर कुछ मिनट में अपने-आप जाँची जाती हैं। ताज़ा सलाह के लिए डैशबोर्ड भी खोल सकते हैं।",
    emptyFilterTitle: "कोई मेल खाती सूचना नहीं",
    emptyFilterBody: "और देखने के लिए दूसरा फ़िल्टर चुनें।",
    goDashboard: "डैशबोर्ड पर जाएँ",
    remove: "सूचना हटाएँ",
    open: "खोलें",
    unreadCount: (n: number) => `${n} अपठित`,
    allRead: "सब पढ़ लिया",
    refresh: "नई चेतावनियाँ देखें",
    refreshing: "देखा जा रहा है…",
    sendTest: "परीक्षण सूचना भेजें",
    testSent: "परीक्षण सूचना भेजी गई — घंटी देखें।",
    testFailed: "परीक्षण सूचना नहीं भेजी जा सकी।",
    synced: (when: string) => `खेत की चेतावनियाँ ${when} अपडेट हुईं`,
    syncing: "खेत की चेतावनियाँ अपडेट हो रही हैं…",
    syncError: "ऑफ़लाइन — सहेजी गई चेतावनियाँ दिख रही हैं। हम अपने-आप फिर कोशिश करेंगे।",
    signedOut: "मौसम, कीट और भाव की चेतावनियाँ पाने के लिए लॉग इन करें।",
  },
} as const;

/**
 * Full notification centre: filters, read/unread state and per-item removal,
 * plus server sync status, a manual refresh, a demo "test alert" button and
 * the alert-settings panel. Backed by the same shared store as the toaster
 * and the dashboard corner, which merges server alerts with client ones.
 */
export function NotificationCenter() {
  const { lang } = useLanguage();
  const {
    notifications,
    unreadCount,
    markRead,
    markAllRead,
    remove,
    clearAll,
    serverStatus,
    lastSyncedAt,
    refreshServer,
  } = useNotifications();
  const t = centerStrings[lang];
  const categoryLabels = notificationCategoryLabels[lang];
  const severityLabels = notificationSeverityLabels[lang];

  const [filter, setFilter] = useState<Filter>("all");
  const [mounted, setMounted] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [testState, setTestState] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  useEffect(() => setMounted(true), []);

  const signedOut = serverStatus === "signed-out";

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshServer(true);
    } finally {
      setRefreshing(false);
    }
  };

  const handleTest = async () => {
    const token = getToken();
    if (!token) return;
    setTestState("sending");
    try {
      await apiSendTestNotification(token, { kind: "weather", severity: "warning" });
      await refreshServer(false);
      setTestState("sent");
    } catch {
      setTestState("error");
    }
  };

  const counts = useMemo(() => {
    const map = new Map<Filter, number>();
    map.set("all", notifications.length);
    map.set("unread", unreadCount);
    notifications.forEach((item) => {
      map.set(item.category, (map.get(item.category) ?? 0) + 1);
    });
    return map;
  }, [notifications, unreadCount]);

  const visibleFilters = filterOrder.filter(
    (key) => key === "all" || key === "unread" || (counts.get(key) ?? 0) > 0,
  );

  const filtered = notifications.filter((item) => {
    if (filter === "all") return true;
    if (filter === "unread") return !item.read;
    return item.category === filter;
  });

  const filterLabel = (key: Filter) =>
    key === "all" ? t.all : key === "unread" ? t.unread : categoryLabels[key];

  return (
    <section className="mx-auto flex max-w-4xl flex-col gap-6">
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Badge>
              <BellRing className="mr-1 h-3.5 w-3.5" aria-hidden />
              {t.eyebrow}
            </Badge>
            <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
              {t.title}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
              {t.subtitle}
            </p>
          </div>
          <Badge
            className={cn(
              "shrink-0",
              unreadCount > 0 && "border-rose-200 bg-rose-50 text-rose-700",
            )}
          >
            {unreadCount > 0 ? t.unreadCount(unreadCount) : t.allRead}
          </Badge>
        </div>

        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 sm:flex-row sm:items-center sm:justify-between">
          <p
            className="flex items-center gap-2 text-xs font-medium text-slate-500"
            role="status"
          >
            {serverStatus === "loading" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                {t.syncing}
              </>
            ) : serverStatus === "error" ? (
              <>
                <CloudOff className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden />
                {t.syncError}
              </>
            ) : signedOut ? (
              t.signedOut
            ) : lastSyncedAt && mounted ? (
              t.synced(formatRelativeTime(lastSyncedAt, lang))
            ) : (
              t.syncing
            )}
          </p>
          {signedOut ? null : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleRefresh()}
                disabled={refreshing || serverStatus === "loading"}
                className={buttonStyles("secondary", "px-3 py-1.5 text-xs")}
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", refreshing && "animate-spin")}
                  aria-hidden
                />
                {refreshing ? t.refreshing : t.refresh}
              </button>
              <button
                type="button"
                onClick={() => void handleTest()}
                disabled={testState === "sending"}
                className={buttonStyles("ghost", "px-3 py-1.5 text-xs")}
              >
                {testState === "sending" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                ) : (
                  <FlaskConical className="h-3.5 w-3.5" aria-hidden />
                )}
                {t.sendTest}
              </button>
            </div>
          )}
        </div>
        {testState === "sent" || testState === "error" ? (
          <p
            className={cn(
              "mt-2 text-xs font-medium",
              testState === "sent" ? "text-emerald-700" : "text-rose-700",
            )}
          >
            {testState === "sent" ? t.testSent : t.testFailed}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-2">
          {visibleFilters.map((key) => {
            const active = filter === key;
            const count = counts.get(key) ?? 0;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                aria-pressed={active}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
                  active
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:text-emerald-800",
                )}
              >
                {filterLabel(key)}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                    active ? "bg-white/20" : "bg-slate-100 text-slate-500",
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {notifications.length > 0 ? (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={markAllRead}
              disabled={unreadCount === 0}
              className={buttonStyles("secondary", "px-4 py-2 text-xs")}
            >
              <CheckCheck className="h-4 w-4" aria-hidden />
              {t.markAll}
            </button>
            <button
              type="button"
              onClick={clearAll}
              className={buttonStyles(
                "ghost",
                "px-4 py-2 text-xs text-rose-600 hover:bg-rose-50",
              )}
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              {t.clearAll}
            </button>
          </div>
        ) : null}
      </Card>

      {signedOut ? null : <NotificationPreferencesPanel />}

      {filtered.length === 0 ? (
        <Card className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Inbox className="h-6 w-6" aria-hidden />
          </span>
          <p className="mt-4 text-base font-bold text-slate-900">
            {notifications.length === 0 ? t.emptyTitle : t.emptyFilterTitle}
          </p>
          <p className="mt-1 max-w-sm text-sm leading-6 text-slate-600">
            {notifications.length === 0 ? t.emptyBody : t.emptyFilterBody}
          </p>
          {notifications.length === 0 ? (
            <Link href="/dashboard" className={buttonStyles("primary", "mt-5")}>
              {t.goDashboard}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          ) : null}
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {filtered.map((notification) => {
            const Icon = notificationIcons[notification.category];
            const text = notificationText(notification, lang);
            const severity = notification.severity;
            const urgent = severity === "warning" || severity === "critical";
            return (
              <li key={notification.id}>
                <Card
                  className={cn(
                    "relative flex gap-4 p-4 transition sm:p-5",
                    notification.read
                      ? "bg-white"
                      : "border-emerald-200 bg-emerald-50/30",
                    severity === "critical" && !notification.read && "border-rose-200 bg-rose-50/30",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl",
                      notificationToneChip[notification.tone],
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>

                  <div className="min-w-0 flex-1 pr-8">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">{text.title}</p>
                      {urgent && severity ? (
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                            notificationSeverityBadge[severity],
                          )}
                        >
                          {severityLabels[severity]}
                        </span>
                      ) : null}
                      {notification.read ? null : (
                        <span className="inline-flex h-2 w-2 rounded-full bg-rose-500" aria-hidden />
                      )}
                    </div>
                    <p className="mt-1 whitespace-pre-line text-sm leading-6 text-slate-600">
                      {text.message}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-medium text-slate-400">
                      <span>{categoryLabels[notification.category]}</span>
                      {mounted ? (
                        <span>
                          {formatRelativeTime(notification.createdAt, lang)}
                        </span>
                      ) : null}
                      {notification.href ? (
                        <Link
                          href={notification.href}
                          onClick={() => markRead(notification.id)}
                          className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                        >
                          {t.open}
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                        </Link>
                      ) : null}
                      {notification.read ? null : (
                        <button
                          type="button"
                          onClick={() => markRead(notification.id)}
                          className="font-semibold text-slate-500 hover:text-slate-800 hover:underline"
                        >
                          {t.markOne}
                        </button>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => remove(notification.id)}
                    aria-label={t.remove}
                    className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
