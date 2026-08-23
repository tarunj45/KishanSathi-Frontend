"use client";

import { useEffect, useState } from "react";

import { DashboardOverview } from "@/components/dashboard/dashboard-overview";
import { apiGetDashboardSummary } from "@/lib/auth-client";
import { dashboardSummary as fallbackSummary } from "@/lib/mock-data";
import type { DashboardSummary } from "@/lib/types";
import { getToken } from "@/lib/use-auth";

export default function DashboardPage() {
  // Start from the mock so first paint is instant; swap to live data on mount.
  const [summary, setSummary] = useState<DashboardSummary>(fallbackSummary);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = getToken();
    if (!token) return;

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
      });

    return () => {
      active = false;
    };
  }, []);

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
