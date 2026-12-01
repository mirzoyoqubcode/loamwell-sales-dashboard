import type { IndexedDataset } from "../data/dataset";

export type RangeKey = "7d" | "30d" | "90d" | "12m";

export interface RangeOption {
  key: RangeKey;
  /** Short label for the switch. */
  label: string;
  /** Accessible / sentence label, e.g. "last 30 days". */
  phrase: string;
  /** Label for the comparison period, e.g. "previous 30 days". */
  previousPhrase: string;
  days: number;
}

export const RANGE_OPTIONS: RangeOption[] = [
  { key: "7d", label: "7d", phrase: "last 7 days", previousPhrase: "previous 7 days", days: 7 },
  { key: "30d", label: "30d", phrase: "last 30 days", previousPhrase: "previous 30 days", days: 30 },
  { key: "90d", label: "90d", phrase: "last 90 days", previousPhrase: "previous 90 days", days: 90 },
  { key: "12m", label: "12m", phrase: "last 12 months", previousPhrase: "previous 12 months", days: 365 },
];

export function rangeOption(key: RangeKey): RangeOption {
  return RANGE_OPTIONS.find((r) => r.key === key) ?? RANGE_OPTIONS[1];
}

/** Inclusive day-index window. */
export interface DayWindow {
  startDay: number;
  endDay: number;
}

export function rangeWindows(ds: IndexedDataset, key: RangeKey): { current: DayWindow; previous: DayWindow } {
  const n = rangeOption(key).days;
  const end = ds.days - 1;
  return {
    current: { startDay: end - n + 1, endDay: end },
    previous: { startDay: end - 2 * n + 1, endDay: end - n },
  };
}

/** Sum a typed per-day array over a window. */
export function sumDays(arr: ArrayLike<number>, w: DayWindow): number {
  let s = 0;
  for (let d = Math.max(0, w.startDay); d <= w.endDay; d++) s += arr[d] ?? 0;
  return s;
}

export function pctChange(current: number, previous: number): number {
  if (previous === 0) return current === 0 ? 0 : Number.POSITIVE_INFINITY;
  return (current - previous) / previous;
}
