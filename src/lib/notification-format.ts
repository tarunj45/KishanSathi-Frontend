import type { LucideIcon } from "lucide-react";
import {
  BellRing,
  Bug,
  CalendarCheck,
  CloudRain,
  Droplets,
  IndianRupee,
  Landmark,
  Users,
  Wallet,
} from "lucide-react";

import type { Lang } from "@/lib/use-language";
import type {
  AppNotification,
  NotificationCategory,
  NotificationSeverity,
  NotificationTone,
} from "@/lib/use-notifications";

export const notificationIcons: Record<NotificationCategory, LucideIcon> = {
  weather: CloudRain,
  market: IndianRupee,
  pest: Bug,
  irrigation: Droplets,
  finance: Wallet,
  task: CalendarCheck,
  scheme: Landmark,
  community: Users,
  system: BellRing,
};

/** Icon chip colours, matching the dashboard tone palette. */
export const notificationToneChip: Record<NotificationTone, string> = {
  green: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  blue: "bg-sky-50 text-sky-700",
  rose: "bg-rose-50 text-rose-700",
};

/** Left accent bar / progress bar colours. */
export const notificationToneAccent: Record<NotificationTone, string> = {
  green: "bg-emerald-500",
  amber: "bg-amber-500",
  blue: "bg-sky-500",
  rose: "bg-rose-500",
};

export const notificationToneRing: Record<NotificationTone, string> = {
  green: "border-emerald-200",
  amber: "border-amber-200",
  blue: "border-sky-200",
  rose: "border-rose-200",
};

export const notificationCategoryLabels: Record<
  Lang,
  Record<NotificationCategory, string>
> = {
  en: {
    weather: "Weather",
    market: "Market",
    pest: "Pest",
    irrigation: "Irrigation",
    finance: "Expenses",
    task: "Tasks",
    scheme: "Schemes",
    community: "Community",
    system: "Update",
  },
  hi: {
    weather: "मौसम",
    market: "बाज़ार",
    pest: "कीट",
    irrigation: "सिंचाई",
    finance: "खर्च",
    task: "काम",
    scheme: "योजनाएँ",
    community: "समुदाय",
    system: "अपडेट",
  },
};

export const notificationSeverityLabels: Record<
  Lang,
  Record<NotificationSeverity, string>
> = {
  en: { info: "Info", warning: "Warning", critical: "Urgent" },
  hi: { info: "जानकारी", warning: "चेतावनी", critical: "तुरंत ध्यान दें" },
};

/** Badge colours for warning / critical server alerts. */
export const notificationSeverityBadge: Record<NotificationSeverity, string> = {
  info: "border-slate-200 bg-slate-50 text-slate-600",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  critical: "border-rose-200 bg-rose-50 text-rose-700",
};

/**
 * Title + message in the farmer's language. Server notifications carry both
 * English and Hindi copies; client-built ones are already localised.
 */
export function notificationText(
  notification: AppNotification,
  lang: Lang,
): { title: string; message: string } {
  if (lang === "hi" && notification.hi) return notification.hi;
  return { title: notification.title, message: notification.message };
}

const relativeStrings = {
  en: {
    now: "just now",
    minute: (n: number) => `${n}m ago`,
    hour: (n: number) => `${n}h ago`,
    day: (n: number) => `${n}d ago`,
  },
  hi: {
    now: "अभी",
    minute: (n: number) => `${n} मिनट पहले`,
    hour: (n: number) => `${n} घंटे पहले`,
    day: (n: number) => `${n} दिन पहले`,
  },
} as const;

/**
 * Short "2m ago" style timestamp. Called only from client components after
 * mount so the server and client never disagree on the current time.
 */
export function formatRelativeTime(iso: string, lang: Lang): string {
  const t = relativeStrings[lang];
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";

  const diffSeconds = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (diffSeconds < 60) return t.now;

  const minutes = Math.floor(diffSeconds / 60);
  if (minutes < 60) return t.minute(minutes);

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t.hour(hours);

  return t.day(Math.floor(hours / 24));
}
