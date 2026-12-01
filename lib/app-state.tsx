"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { getDataset, type IndexedDataset } from "./data/dataset";
import type { RangeKey } from "./selectors/range";
import { NOT_HYDRATED, STORAGE_KEYS, useStoredValue } from "./storage";

export interface Profile {
  name: string;
  email: string;
  role: string;
  weeklySummary: boolean;
}

export const DEFAULT_PROFILE: Profile = {
  name: "Jordan Ellis",
  email: "jordan@loamwell.example",
  role: "Store manager",
  weeklySummary: true,
};

export function parseProfile(raw: string | null): Profile {
  if (!raw) return DEFAULT_PROFILE;
  try {
    const p = JSON.parse(raw) as Partial<Profile>;
    return {
      name: typeof p.name === "string" && p.name.trim() ? p.name : DEFAULT_PROFILE.name,
      email: typeof p.email === "string" && p.email.trim() ? p.email : DEFAULT_PROFILE.email,
      role: typeof p.role === "string" && p.role ? p.role : DEFAULT_PROFILE.role,
      weeklySummary: typeof p.weeklySummary === "boolean" ? p.weeklySummary : DEFAULT_PROFILE.weeklySummary,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function useProfile(): [Profile, (p: Profile) => void] {
  const [raw, setRaw] = useStoredValue(STORAGE_KEYS.profile);
  const profile = useMemo(() => parseProfile(raw && raw !== NOT_HYDRATED ? raw : null), [raw]);
  return [profile, (p: Profile) => setRaw(JSON.stringify(p))];
}

interface DashboardState {
  range: RangeKey;
  setRange: (r: RangeKey) => void;
}

const DashboardContext = createContext<DashboardState | null>(null);

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [range, setRange] = useState<RangeKey>("30d");
  const value = useMemo(() => ({ range, setRange }), [range]);
  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard(): DashboardState {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error("useDashboard must be used inside DashboardProvider");
  return ctx;
}

/** The generated demo dataset (memoized for the page's lifetime). */
export function useDataset(): IndexedDataset {
  return getDataset();
}
