"use client";

import { useCallback, useState } from "react";

import { DiseaseDetector } from "./disease-detector";
import { DiseaseHistory } from "./disease-history";

/**
 * Client wrapper for the disease page: the detector on top and the scan
 * history / treatment tracker below. Every successful detection is saved by
 * the backend, so we just bump a key to make the history refetch.
 */
export function DiseaseWorkspace() {
  const [historyKey, setHistoryKey] = useState(0);
  const handleDetected = useCallback(() => setHistoryKey((k) => k + 1), []);

  return (
    <div className="flex w-full flex-col gap-8">
      <DiseaseDetector onDetected={handleDetected} />
      <DiseaseHistory refreshKey={historyKey} />
    </div>
  );
}
