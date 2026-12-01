"use client";

import { useEffect, useSyncExternalStore } from "react";
import { NOT_HYDRATED, STORAGE_KEYS, useStoredValue } from "./storage";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

const QUERY = "(prefers-color-scheme: dark)";

function subscribeSystem(callback: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function useSystemPrefersDark(): boolean {
  return useSyncExternalStore(
    subscribeSystem,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}

function parsePreference(v: string | null): ThemePreference {
  return v === "light" || v === "dark" ? v : "system";
}

export function useTheme(): {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  hydrated: boolean;
  setPreference: (p: ThemePreference) => void;
} {
  const [stored, setStored] = useStoredValue(STORAGE_KEYS.theme);
  const systemDark = useSystemPrefersDark();
  const hydrated = stored !== NOT_HYDRATED;
  const preference = parsePreference(hydrated ? stored : null);
  const resolved: ResolvedTheme = preference === "system" ? (systemDark ? "dark" : "light") : preference;
  return {
    preference,
    resolved,
    hydrated,
    setPreference: (p) => setStored(p),
  };
}

/** Keeps <html data-theme> in sync with the stored preference and the OS setting. */
export function ThemeSync() {
  const { resolved, hydrated } = useTheme();
  useEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.style.colorScheme = resolved;
  }, [resolved, hydrated]);
  return null;
}
