import { DAY_MS, generateDataset } from "./generate";
import type { Dataset, Order } from "./types";

/** Per-day totals, indexed by day number. Used by every time-based selector. */
export interface DailyTotals {
  /** Order totals of non-cancelled orders placed that day. */
  gross: Float64Array;
  /** Count of non-cancelled orders placed that day. */
  orders: Uint32Array;
  /** Refund amounts issued that day (by refund date). */
  refunds: Float64Array;
  /** Number of refunds issued that day. */
  refundCount: Uint32Array;
  /** Index of the first order placed on day d; length is days + 1. */
  firstOrderIndex: Uint32Array;
}

export interface IndexedDataset extends Dataset {
  daily: DailyTotals;
}

let cache: IndexedDataset | null = null;

function buildDaily(ds: Dataset): DailyTotals {
  const gross = new Float64Array(ds.days);
  const orders = new Uint32Array(ds.days);
  const refunds = new Float64Array(ds.days);
  const refundCount = new Uint32Array(ds.days);
  const firstOrderIndex = new Uint32Array(ds.days + 1);

  let cursor = 0;
  for (let d = 0; d <= ds.days; d++) {
    while (cursor < ds.orders.length && ds.orders[cursor].day < d) cursor++;
    firstOrderIndex[d] = cursor;
  }

  for (const o of ds.orders) {
    if (o.status !== "cancelled") {
      gross[o.day] += o.total;
      orders[o.day] += 1;
    }
    const refund = o.timeline.find((e) => e.type === "refunded");
    if (refund) {
      const rd = Math.floor((refund.at - ds.start) / DAY_MS);
      if (rd >= 0 && rd < ds.days) {
        refunds[rd] += o.total;
        refundCount[rd] += 1;
      }
    }
  }
  return { gross, orders, refunds, refundCount, firstOrderIndex };
}

/** The demo dataset. Generated once per page load from a fixed seed, so it is identical every time. */
export function getDataset(): IndexedDataset {
  if (!cache) {
    const ds = generateDataset();
    cache = { ...ds, daily: buildDaily(ds) };
  }
  return cache;
}

/** Orders placed between two day indexes, inclusive. */
export function ordersBetweenDays(ds: IndexedDataset, startDay: number, endDay: number): Order[] {
  const s = Math.max(0, startDay);
  const e = Math.min(ds.days - 1, endDay);
  if (e < s) return [];
  return ds.orders.slice(ds.daily.firstOrderIndex[s], ds.daily.firstOrderIndex[e + 1]);
}

export function dayIndexOf(ds: Dataset, ms: number): number {
  return Math.floor((ms - ds.start) / DAY_MS);
}

export function dayStartMs(ds: Dataset, day: number): number {
  return ds.start + day * DAY_MS;
}
