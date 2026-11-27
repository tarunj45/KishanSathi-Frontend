"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, BellRing, CheckCheck, Inbox } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  formatRelativeTime,
  notificationCategoryLabels,
  notificationIcons,
  notificationText,
  notificationToneChip,
} from "@/lib/notification-format";
import { useLanguage } from "@/lib/use-language";
import { useNotifications } from "@/lib/use-notifications";
import { cn } from "@/lib/utils";

/** How many notifications the dashboard corner shows. */
const VISIBLE_COUNT = 3;

const cornerStrings = {
  en: {
    eyebrow: "Notification corner",
    title: "Latest for your farm",
    newSuffix: "new",
    allRead: "all read",
    markAll: "Mark all read",
    viewAll: "View all notifications",
    emptyTitle: "You're all caught up",
    emptyBody: "New weather, market and pest alerts will land here.",
  },
  hi: {
    eyebrow: "सूचना कोना",
    title: "आपके खेत की ताज़ा जानकारी",
    newSuffix: "नई",
    allRead: "सब पढ़ी गईं",
    markAll: "सभी पढ़ी हुई करें",
    viewAll: "सभी सूचनाएँ देखें",
    emptyTitle: "कोई नई सूचना नहीं",
    emptyBody: "मौसम, बाज़ार और कीट की नई चेतावनियाँ यहाँ दिखेंगी।",
  },
} as const;

/**
 * Compact dashboard widget with the three most recent notifications. Reads the
 * same store as the toaster, so an alert that just slid away on the right is
 * immediately visible here.
 */
export function NotificationCorner() {
  const { lang } = useLanguage();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const t = cornerStrings[lang];

  // Relative timestamps depend on the clock, so only render them after mount.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const visible = notifications.slice(0, VISIBLE_COUNT);

  return (
    <Card className="flex flex-col p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
            <BellRing className="h-4 w-4" aria-hidden />
            {t.eyebrow}
          </p>
          <h2 className="mt-1 text-lg font-bold text-slate-900 sm:text-xl">
            {t.title}
          </h2>
        </div>
        {unreadCount > 0 ? (
          <Badge className="shrink-0 border-rose-200 bg-rose-50 text-rose-700">
            {unreadCount} {t.newSuffix}
          </Badge>
        ) : (
          <Badge className="shrink-0">{t.allRead}</Badge>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Inbox className="h-5 w-5" aria-hidden />
          </span>
          <p className="mt-3 text-sm font-semibold text-slate-800">
            {t.emptyTitle}
          </p>
          <p className="mt-1 text-sm text-slate-500">{t.emptyBody}</p>
        </div>
      ) : (
        <ul className="mt-5 space-y-3">
          {visible.map((notification) => {
            const Icon = notificationIcons[notification.category];
            const text = notificationText(notification, lang);
            return (
              <li key={notification.id}>
                <Link
                  href={notification.href ?? "/notifications"}
                  onClick={() => markRead(notification.id)}
                  className={cn(
                    "flex gap-3 rounded-2xl border p-4 transition hover:border-emerald-200 hover:bg-emerald-50/40",
                    notification.read
                      ? "border-slate-200 bg-slate-50"
                      : "border-emerald-200 bg-white shadow-sm",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                      notificationToneChip[notification.tone],
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {text.title}
                      </p>
                      {notification.read ? null : (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full bg-rose-500"
                          aria-hidden
                        />
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-600">
                      {text.message}
                    </p>
                    <p className="mt-1.5 text-xs font-medium text-slate-400">
                      {notificationCategoryLabels[lang][notification.category]}
                      {mounted
                        ? ` · ${formatRelativeTime(notification.createdAt, lang)}`
                        : ""}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/notifications"
          className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline"
        >
          {t.viewAll}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
        {unreadCount > 0 ? (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <CheckCheck className="h-4 w-4" aria-hidden />
            {t.markAll}
          </button>
        ) : null}
      </div>
    </Card>
  );
}
