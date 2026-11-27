"use client";

import { useEffect, useRef, useState } from "react";

import { DashboardOverview } from "@/components/dashboard/dashboard-overview";
import { apiGetDashboardSummary } from "@/lib/auth-client";
import { dashboardSummary as fallbackSummary } from "@/lib/mock-data";
import { buildDashboardNotifications } from "@/lib/notification-feed";
import type { DashboardSummary } from "@/lib/types";
import { getToken } from "@/lib/use-auth";
import { useLanguage } from "@/lib/use-language";
import { notifyMany } from "@/lib/use-notifications";

/** Only greet with toasts once per browser session, not on every navigation. */
const SEEN_KEY = "ks-notif-seeded";
/** Small delay so the toasts land after the dashboard has painted. */
const FIRST_TOAST_DELAY = 900;
/** Gap between consecutive toasts so they cascade in. */
const TOAST_STAGGER = 800;

export default function DashboardPage() {
  // Start from the mock so first paint is instant; swap to live data on mount.
  const [summary, setSummary] = useState<DashboardSummary>(fallbackSummary);
  const [error, setError] = useState<string | null>(null);
  // True once the live fetch has settled (or there was nothing to fetch), so
  // notifications are built from the freshest data available.
  const [settled, setSettled] = useState(false);
  const { lang } = useLanguage();
  const seededRef = useRef(false);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setSettled(true);
      return;
    }

    let active = true;
    apiGetDashboardSummary(token)
      .then((live) => {
        if (active) setSummary(live);
      })
      .catch((err: unknown) => {
        // Keep the fallback visible if the live fetch fails.
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load live data.",
          );
        }
      })
      .finally(() => {
        if (active) setSettled(true);
      });

    return () => {
      active = false;
    };
  }, []);

  // Announce the day's advisories as toasts, which then settle into the
  // notification corner and the notification centre.
  useEffect(() => {
    if (!settled || seededRef.current) return;
    if (typeof window === "undefined") return;
    if (window.sessionStorage.getItem(SEEN_KEY) === "true") {
      seededRef.current = true;
      return;
    }

    const feed = buildDashboardNotifications(summary, lang);
    if (feed.length === 0) return;

    seededRef.current = true;
    window.sessionStorage.setItem(SEEN_KEY, "true");

    const handle = setTimeout(() => notifyMany(feed, TOAST_STAGGER), FIRST_TOAST_DELAY);
    return () => clearTimeout(handle);
  }, [settled, summary, lang]);

  return (
    <>
      {error ? (
        <p className="mx-auto mb-4 max-w-6xl rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800">
          Showing sample data — {error}
        </p>
      ) : null}
      <DashboardOverview summary={summary} />
    </>
  );
}
