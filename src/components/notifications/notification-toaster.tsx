"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

import {
  notificationIcons,
  notificationText,
  notificationToneAccent,
  notificationToneChip,
  notificationToneRing,
} from "@/lib/notification-format";
import { type Lang, useLanguage } from "@/lib/use-language";
import {
  DEFAULT_TOAST_DURATION,
  getToastDuration,
  type AppNotification,
  useNotificationSync,
  useNotifications,
} from "@/lib/use-notifications";
import { cn } from "@/lib/utils";

/** Must match the toast-out keyframe duration in globals.css. */
const EXIT_MS = 260;

const toasterStrings = {
  en: { dismiss: "Dismiss notification", region: "Notifications" },
  hi: { dismiss: "सूचना हटाएँ", region: "सूचनाएँ" },
} as const;

/**
 * Fixed top-right toast stack. Toasts slide in, count down (paused while the
 * pointer is over the stack), then slide out to the right — after which they
 * live on in the notification centre and the dashboard corner.
 *
 * The toaster is mounted once in the portal shell, so it also owns the
 * server-inbox poller: alerts generated on the backend (weather, pests,
 * prices, community replies...) arrive here every couple of minutes.
 */
export function NotificationToaster() {
  useNotificationSync();
  const { toasts, dismissToast, markRead, pauseToasts, resumeToasts } =
    useNotifications();
  const { lang } = useLanguage();
  const router = useRouter();
  const t = toasterStrings[lang];

  // Toasts removed from the store are kept around briefly so the exit
  // animation can play before they leave the DOM.
  const [exiting, setExiting] = useState<AppNotification[]>([]);
  const previousRef = useRef<AppNotification[]>([]);

  useEffect(() => {
    const removed = previousRef.current.filter(
      (prev) => !toasts.some((toast) => toast.id === prev.id),
    );
    previousRef.current = toasts;
    if (removed.length === 0) return;

    setExiting((current) => [...current, ...removed]);
    const removedIds = new Set(removed.map((item) => item.id));
    const handle = setTimeout(() => {
      setExiting((current) => current.filter((item) => !removedIds.has(item.id)));
    }, EXIT_MS);

    return () => clearTimeout(handle);
  }, [toasts]);

  if (toasts.length === 0 && exiting.length === 0) return null;

  const handleOpen = (notification: AppNotification) => {
    markRead(notification.id);
    dismissToast(notification.id);
    if (notification.href) router.push(notification.href);
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-[4.75rem] z-[60] flex flex-col items-center gap-2 px-3 sm:inset-x-auto sm:right-4 sm:top-20 sm:items-end sm:px-0"
      role="region"
      aria-label={t.region}
    >
      <div
        className="toast-stack pointer-events-auto flex w-full max-w-sm flex-col gap-2"
        onMouseEnter={pauseToasts}
        onMouseLeave={resumeToasts}
        onFocusCapture={pauseToasts}
        onBlurCapture={resumeToasts}
      >
        <div aria-live="polite" aria-atomic="false" className="contents">
          {toasts.map((toast) => (
            <ToastCard
              key={toast.id}
              notification={toast}
              lang={lang}
              dismissLabel={t.dismiss}
              onOpen={() => handleOpen(toast)}
              onDismiss={() => dismissToast(toast.id)}
            />
          ))}
        </div>
        {exiting.map((toast) => (
          <ToastCard
            key={toast.id}
            notification={toast}
            lang={lang}
            dismissLabel={t.dismiss}
            leaving
          />
        ))}
      </div>
    </div>
  );
}

interface ToastCardProps {
  notification: AppNotification;
  lang: Lang;
  dismissLabel: string;
  leaving?: boolean;
  onOpen?: () => void;
  onDismiss?: () => void;
}

function ToastCard({
  notification,
  lang,
  dismissLabel,
  leaving = false,
  onOpen,
  onDismiss,
}: ToastCardProps) {
  const Icon = notificationIcons[notification.category];
  const text = notificationText(notification, lang);
  const duration = leaving
    ? DEFAULT_TOAST_DURATION
    : getToastDuration(notification.id);

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-2xl border bg-white/95 shadow-[0_16px_40px_rgba(15,23,42,0.16)] backdrop-blur",
        notificationToneRing[notification.tone],
        notification.severity === "critical" && "ring-2 ring-rose-300",
        leaving ? "animate-toast-out" : "animate-toast-in",
      )}
      role="status"
    >
      <div className="flex items-start gap-3 p-4 pr-10">
        <span
          className={cn(
            "mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
            notificationToneChip[notification.tone],
          )}
        >
          <Icon className="h-4 w-4" aria-hidden />
        </span>

        <button
          type="button"
          onClick={onOpen}
          disabled={leaving}
          className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 rounded-lg"
        >
          <p className="text-sm font-bold text-slate-900">{text.title}</p>
          <p className="mt-1 line-clamp-3 text-sm leading-6 text-slate-600">
            {text.message}
          </p>
        </button>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        disabled={leaving}
        aria-label={dismissLabel}
        className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      >
        <X className="h-4 w-4" />
      </button>

      {/* Countdown bar. Pauses together with the timer on hover. */}
      {duration > 0 ? (
        <span className="absolute inset-x-0 bottom-0 h-1 bg-slate-100">
          <span
            className={cn(
              "toast-timer block h-full origin-left",
              notificationToneAccent[notification.tone],
            )}
            style={{ animationDuration: `${duration}ms` }}
          />
        </span>
      ) : null}
    </div>
  );
}
