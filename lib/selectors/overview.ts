import { CATEGORIES, CHANNELS, COUNTRY_NAME } from "../data/catalog";
import { DAY_MS } from "../data/generate";
import { ordersBetweenDays, type IndexedDataset } from "../data/dataset";
import type { CategoryId, Channel, CountryCode, Product } from "../data/types";
import { formatDateShort, formatMonth, formatMonthYear, formatWeekdayDate } from "../format";
import { pctChange, rangeOption, rangeWindows, sumDays, type DayWindow, type RangeKey } from "./range";

export type KpiKey = "revenue" | "orders" | "aov" | "refundRate";
export type KpiFormat = "currency" | "number" | "percent";

export interface SparkPoint {
  label: string;
  value: number;
}

export interface Kpi {
  key: KpiKey;
  label: string;
  value: number;
  previous: number;
  change: number;
  /** Whether a rising value is good news (false for refund rate). */
  upIsGood: boolean;
  format: KpiFormat;
  spark: SparkPoint[];
}

interface WindowTotals {
  revenue: number;
  gross: number;
  orders: number;
  refundCount: number;
}

function totals(ds: IndexedDataset, w: DayWindow): WindowTotals {
  const gross = sumDays(ds.daily.gross, w);
  const refunds = sumDays(ds.daily.refunds, w);
  return {
    revenue: gross - refunds,
    gross,
    orders: sumDays(ds.daily.orders, w),
    refundCount: sumDays(ds.daily.refundCount, w),
  };
}

function metric(key: KpiKey, t: WindowTotals): number {
  switch (key) {
    case "revenue":
      return t.revenue;
    case "orders":
      return t.orders;
    case "aov":
      return t.orders ? t.gross / t.orders : 0;
    case "refundRate":
      return t.orders ? t.refundCount / t.orders : 0;
  }
}

interface Bucket {
  window: DayWindow;
  label: string;
  tick: string;
}

function bucketLabel(ds: IndexedDataset, w: DayWindow): string {
  const a = ds.start + w.startDay * DAY_MS;
  const b = ds.start + w.endDay * DAY_MS;
  return w.startDay === w.endDay ? formatWeekdayDate(a) : `${formatDateShort(a)} to ${formatDateShort(b)}`;
}

/** Calendar-month buckets covering a window. */
function monthBuckets(ds: IndexedDataset, w: DayWindow): Bucket[] {
  const buckets: Bucket[] = [];
  let current: Bucket | null = null;
  let currentKey = "";
  for (let d = w.startDay; d <= w.endDay; d++) {
    const ms = ds.start + d * DAY_MS;
    const date = new Date(ms);
    const key = `${date.getUTCFullYear()}-${date.getUTCMonth()}`;
    if (key !== currentKey) {
      current = { window: { startDay: d, endDay: d }, label: formatMonthYear(ms), tick: formatMonth(ms) };
      currentKey = key;
      buckets.push(current);
    } else if (current) {
      current.window.endDay = d;
    }
  }
  return buckets;
}

/** Up to `k` near-equal buckets across a window. */
function evenBuckets(ds: IndexedDataset, w: DayWindow, k: number): Bucket[] {
  const n = w.endDay - w.startDay + 1;
  const count = Math.min(n, k);
  const buckets: Bucket[] = [];
  for (let i = 0; i < count; i++) {
    const s = w.startDay + Math.floor((i * n) / count);
    const e = w.startDay + Math.floor(((i + 1) * n) / count) - 1;
    const win = { startDay: s, endDay: e };
    buckets.push({ window: win, label: bucketLabel(ds, win), tick: formatDateShort(ds.start + s * DAY_MS) });
  }
  return buckets;
}

function sparkBuckets(ds: IndexedDataset, key: RangeKey, w: DayWindow): Bucket[] {
  return key === "12m" ? monthBuckets(ds, w) : evenBuckets(ds, w, 12);
}

const KPI_META: { key: KpiKey; label: string; upIsGood: boolean; format: KpiFormat }[] = [
  { key: "revenue", label: "Revenue", upIsGood: true, format: "currency" },
  { key: "orders", label: "Orders", upIsGood: true, format: "number" },
  { key: "aov", label: "Average order value", upIsGood: true, format: "currency" },
  { key: "refundRate", label: "Refund rate", upIsGood: false, format: "percent" },
];

export function selectKpis(ds: IndexedDataset, key: RangeKey): Kpi[] {
  const { current, previous } = rangeWindows(ds, key);
  const cur = totals(ds, current);
  const prev = totals(ds, previous);
  const buckets = sparkBuckets(ds, key, current);
  const bucketTotals = buckets.map((b) => ({ label: b.label, t: totals(ds, b.window) }));

  return KPI_META.map((m) => {
    const value = metric(m.key, cur);
    const previousValue = metric(m.key, prev);
    return {
      ...m,
      value,
      previous: previousValue,
      change: pctChange(value, previousValue),
      spark: bucketTotals.map((b) => ({ label: b.label, value: metric(m.key, b.t) })),
    };
  });
}

export interface RevenuePoint {
  /** Short x-axis tick. */
  tick: string;
  /** Full label for the current period bucket. */
  label: string;
  /** Full label for the matching previous period bucket. */
  previousLabel: string;
  current: number;
  previous: number;
}

export function selectRevenueSeries(ds: IndexedDataset, key: RangeKey): RevenuePoint[] {
  const { current, previous } = rangeWindows(ds, key);
  const net = (w: DayWindow) => sumDays(ds.daily.gross, w) - sumDays(ds.daily.refunds, w);

  if (key === "12m") {
    const cur = monthBuckets(ds, current);
    const prev = monthBuckets(ds, previous);
    return cur.map((b, i) => ({
      tick: b.tick,
      label: b.label,
      previousLabel: prev[i]?.label ?? "",
      current: net(b.window),
      previous: prev[i] ? net(prev[i].window) : 0,
    }));
  }

  const n = rangeOption(key).days;
  const points: RevenuePoint[] = [];
  for (let i = 0; i < n; i++) {
    const cd = current.startDay + i;
    const pd = previous.startDay + i;
    const cms = ds.start + cd * DAY_MS;
    const pms = ds.start + pd * DAY_MS;
    points.push({
      tick: formatDateShort(cms),
      label: formatWeekdayDate(cms),
      previousLabel: formatWeekdayDate(pms),
      current: net({ startDay: cd, endDay: cd }),
      previous: pd >= 0 ? net({ startDay: pd, endDay: pd }) : 0,
    });
  }
  return points;
}

export interface CategorySales {
  id: CategoryId;
  label: string;
  sales: number;
  previous: number;
  change: number;
  units: number;
  share: number;
}

function itemSalesByCategory(ds: IndexedDataset, w: DayWindow) {
  const sales = new Map<CategoryId, { sales: number; units: number }>();
  for (const c of CATEGORIES) sales.set(c.id, { sales: 0, units: 0 });
  for (const o of ordersBetweenDays(ds, w.startDay, w.endDay)) {
    if (o.status === "cancelled") continue;
    for (const it of o.items) {
      const p = ds.productById.get(it.productId);
      if (!p) continue;
      const row = sales.get(p.category)!;
      row.sales += it.quantity * it.unitPrice;
      row.units += it.quantity;
    }
  }
  return sales;
}

export function selectCategorySales(ds: IndexedDataset, key: RangeKey): CategorySales[] {
  const { current, previous } = rangeWindows(ds, key);
  const cur = itemSalesByCategory(ds, current);
  const prev = itemSalesByCategory(ds, previous);
  let total = 0;
  for (const v of cur.values()) total += v.sales;
  return CATEGORIES.map((c) => {
    const row = cur.get(c.id)!;
    const p = prev.get(c.id)!;
    return {
      id: c.id,
      label: c.label,
      sales: row.sales,
      previous: p.sales,
      change: pctChange(row.sales, p.sales),
      units: row.units,
      share: total ? row.sales / total : 0,
    };
  }).sort((a, b) => b.sales - a.sales);
}

export interface ChannelSales {
  channel: Channel;
  sales: number;
  orders: number;
  aov: number;
  share: number;
}

export function selectChannelSales(ds: IndexedDataset, key: RangeKey): ChannelSales[] {
  const { current } = rangeWindows(ds, key);
  const map = new Map<Channel, { sales: number; orders: number }>();
  for (const ch of CHANNELS) map.set(ch, { sales: 0, orders: 0 });
  for (const o of ordersBetweenDays(ds, current.startDay, current.endDay)) {
    if (o.status === "cancelled") continue;
    const row = map.get(o.channel)!;
    row.sales += o.total;
    row.orders += 1;
  }
  let total = 0;
  for (const v of map.values()) total += v.sales;
  // Fixed channel order, so each channel keeps its color whatever the range.
  return CHANNELS.map((ch) => {
    const row = map.get(ch)!;
    return {
      channel: ch,
      sales: row.sales,
      orders: row.orders,
      aov: row.orders ? row.sales / row.orders : 0,
      share: total ? row.sales / total : 0,
    };
  });
}

export interface ProductSales {
  product: Product;
  units: number;
  sales: number;
  orders: number;
  /** Sales relative to the best seller in the list (0 to 1). */
  relative: number;
}

export function selectTopProducts(ds: IndexedDataset, key: RangeKey, limit = 8): ProductSales[] {
  const { current } = rangeWindows(ds, key);
  const map = new Map<string, { units: number; sales: number; orders: number }>();
  for (const o of ordersBetweenDays(ds, current.startDay, current.endDay)) {
    if (o.status === "cancelled") continue;
    for (const it of o.items) {
      const row = map.get(it.productId) ?? { units: 0, sales: 0, orders: 0 };
      row.units += it.quantity;
      row.sales += it.quantity * it.unitPrice;
      row.orders += 1;
      map.set(it.productId, row);
    }
  }
  const rows = [...map.entries()]
    .map(([id, r]) => ({ product: ds.productById.get(id)!, ...r }))
    .filter((r) => r.product)
    .sort((a, b) => b.sales - a.sales)
    .slice(0, limit);
  const max = rows[0]?.sales ?? 0;
  return rows.map((r) => ({ ...r, relative: max ? r.sales / max : 0 }));
}

export interface CountrySales {
  code: CountryCode | "other";
  label: string;
  sales: number;
  orders: number;
  share: number;
}

/** Order value by shipping country: the top `limit` countries, the rest folded into "Other countries". */
export function selectCountrySales(ds: IndexedDataset, key: RangeKey, limit = 5): CountrySales[] {
  const { current } = rangeWindows(ds, key);
  const map = new Map<CountryCode, { sales: number; orders: number }>();
  let total = 0;
  for (const o of ordersBetweenDays(ds, current.startDay, current.endDay)) {
    if (o.status === "cancelled") continue;
    const row = map.get(o.country) ?? { sales: 0, orders: 0 };
    row.sales += o.total;
    row.orders += 1;
    map.set(o.country, row);
    total += o.total;
  }
  const ranked = [...map.entries()].sort((a, b) => b[1].sales - a[1].sales);
  const rows: CountrySales[] = ranked.slice(0, limit).map(([code, r]) => ({
    code,
    label: COUNTRY_NAME[code],
    sales: r.sales,
    orders: r.orders,
    share: total ? r.sales / total : 0,
  }));
  const rest = ranked.slice(limit);
  if (rest.length > 0) {
    const sales = rest.reduce((s, [, r]) => s + r.sales, 0);
    rows.push({
      code: "other",
      label: `Other countries (${rest.length})`,
      sales,
      orders: rest.reduce((s, [, r]) => s + r.orders, 0),
      share: total ? sales / total : 0,
    });
  }
  return rows;
}
