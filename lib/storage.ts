"use client";

import { useCallback, useSyncExternalStore } from "react";

/** localStorage keys used by the demo. Everything stays in this browser. */
export const STORAGE_KEYS = {
  auth: "lw-demo-auth",
  theme: "lw-theme",
  sidebar: "lw-sidebar-collapsed",
  profile: "lw-profile",
} as const;

const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = () => callback();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

export function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Storage can be unavailable (private mode, blocked site data). The demo still works for this session.
  }
  emit();
}

/** Marker returned before hydration, so callers can render a neutral state on the server. */
export const NOT_HYDRATED = "\u0000not-hydrated";

/**
 * Reads a localStorage key as external state. Returns NOT_HYDRATED during prerender and hydration,
 * then the stored value (or null).
 */
export function useStoredValue(key: string): [string | null, (value: string | null) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => readStorage(key),
    () => NOT_HYDRATED,
  );
  const set = useCallback((v: string | null) => writeStorage(key, v), [key]);
  return [value, set];
}
