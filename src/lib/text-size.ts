"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

/**
 * Large-text accessibility setting.
 *
 * Tailwind sizes are rem-based, so scaling the root font size scales the whole
 * interface (text, spacing, buttons) consistently. The choice is saved in
 * localStorage and applied as soon as this module loads in the browser, and
 * again by `<TextSizeApplier />` (mounted in the app shell) on every page.
 */

export type TextSize = "normal" | "large" | "xl";

export const TEXT_SIZE_KEY = "ks-text-size";

export const TEXT_SIZE_SCALE: Record<TextSize, string> = {
  normal: "100%",
  large: "112.5%",
  xl: "125%",
};

export const TEXT_SIZES: TextSize[] = ["normal", "large", "xl"];

function isTextSize(value: unknown): value is TextSize {
  return value === "normal" || value === "large" || value === "xl";
}

function readInitial(): TextSize {
  if (typeof window === "undefined") return "normal";
  try {
    const saved = window.localStorage.getItem(TEXT_SIZE_KEY);
    return isTextSize(saved) ? saved : "normal";
  } catch {
    return "normal";
  }
}

export function applyTextSize(size: TextSize) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (size === "normal") root.style.removeProperty("font-size");
  else root.style.fontSize = TEXT_SIZE_SCALE[size];
  root.dataset.textSize = size;
}

let current: TextSize = "normal";
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  current = readInitial();
  applyTextSize(current);
  window.addEventListener("storage", (event) => {
    if (event.key === TEXT_SIZE_KEY) {
      current = readInitial();
      applyTextSize(current);
      listeners.forEach((l) => l());
    }
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => current;
const getServerSnapshot = (): TextSize => "normal";

export function setTextSize(next: TextSize) {
  current = next;
  if (typeof window !== "undefined") {
    try {
      if (next === "normal") window.localStorage.removeItem(TEXT_SIZE_KEY);
      else window.localStorage.setItem(TEXT_SIZE_KEY, next);
    } catch {
      /* ignore storage errors */
    }
  }
  applyTextSize(next);
  listeners.forEach((l) => l());
}

/** Reactive text-size preference; applies the size to <html> while mounted. */
export function useTextSize() {
  const size = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    applyTextSize(size);
  }, [size]);

  const setSize = useCallback((next: TextSize) => setTextSize(next), []);
  return { size, setSize };
}

/** Renders nothing; keeps the saved text size applied on every portal page. */
export function TextSizeApplier() {
  useTextSize();
  return null;
}
