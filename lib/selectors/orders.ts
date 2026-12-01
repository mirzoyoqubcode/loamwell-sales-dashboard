import { CHANNEL_LABEL, COUNTRY_NAME, STATUSES, STATUS_LABEL, STATUS_ORDER } from "../data/catalog";
import { DAY_MS } from "../data/generate";
import type { IndexedDataset } from "../data/dataset";
import type { Channel, Order, OrderStatus } from "../data/types";
import { toIsoDate } from "../format";

export type DatePreset = "all" | "7d" | "30d" | "90d" | "12m" | "custom";

export const DATE_PRESETS: { key: DatePreset; label: string; days?: number }[] = [
  { key: "all", label: "All time" },
  { key: "7d", label: "Last 7 days", days: 7 },
  { key: "30d", label: "Last 30 days", days: 30 },
  { key: "90d", label: "Last 90 days", days: 90 },
  { key: "12m", label: "Last 12 months", days: 365 },
  { key: "custom", label: "Custom range" },
];

export interface OrderFilters {
  query: string;
  status: OrderStatus | "all";
  channel: Channel | "all";
  datePreset: DatePreset;
  /** ISO dates (YYYY-MM-DD), used when datePreset is "custom". */
  from: string;
  to: string;
}

export const DEFAULT_ORDER_FILTERS: OrderFilters = {
  query: "",
  status: "all",
  channel: "all",
  datePreset: "all",
  from: "",
  to: "",
};

export type OrderSortKey = "id" | "placedAt" | "customer" | "items" | "status" | "total";
export interface SortState<K extends string> {
  key: K;
  dir: "asc" | "desc";
}

/** Millisecond bounds [from, to) for a filter's date setting. */
export function dateBounds(ds: IndexedDataset, f: Pick<OrderFilters, "datePreset" | "from" | "to">): [number, number] {
  const endExclusive = ds.lastDay + DAY_MS;
  if (f.datePreset === "all") return [ds.start, endExclusive];
  if (f.datePreset === "custom") {
    const from = f.from ? Date.parse(`${f.from}T00:00:00Z`) : ds.start;
    const to = f.to ? Date.parse(`${f.to}T00:00:00Z`) + DAY_MS : endExclusive;
    return [Number.isNaN(from) ? ds.start : from, Number.isNaN(to) ? endExclusive : to];
  }
  const days = DATE_PRESETS.find((p) => p.key === f.datePreset)?.days ?? 30;
  return [endExclusive - days * DAY_MS, endExclusive];
}

function matchesQuery(ds: IndexedDataset, o: Order, q: string): boolean {
  if (!q) return true;
  if (o.id.toLowerCase().includes(q)) return true;
  const c = ds.customerById.get(o.customerId);
  if (c && (c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q))) return true;
  for (const it of o.items) {
    const p = ds.productById.get(it.productId);
    if (p && p.name.toLowerCase().includes(q)) return true;
  }
  return false;
}

/** Orders matching everything except the status filter. Status counts are taken from this set. */
export function filterOrdersExceptStatus(ds: IndexedDataset, f: OrderFilters): Order[] {
  const q = f.query.trim().toLowerCase();
  const [from, to] = dateBounds(ds, f);
  return ds.orders.filter(
    (o) =>
      o.placedAt >= from &&
      o.placedAt < to &&
      (f.channel === "all" || o.channel === f.channel) &&
      matchesQuery(ds, o, q),
  );
}

export function statusCounts(orders: Order[]): Record<OrderStatus | "all", number> {
  const counts = { all: orders.length } as Record<OrderStatus | "all", number>;
  for (const s of STATUSES) counts[s] = 0;
  for (const o of orders) counts[o.status] += 1;
  return counts;
}

export function sortOrders(ds: IndexedDataset, orders: Order[], sort: SortState<OrderSortKey>): Order[] {
  const dir = sort.dir === "asc" ? 1 : -1;
  const name = (o: Order) => ds.customerById.get(o.customerId)?.name ?? "";
  const copy = [...orders];
  copy.sort((a, b) => {
    let cmp = 0;
    switch (sort.key) {
      case "id":
      case "placedAt":
        cmp = a.placedAt - b.placedAt;
        break;
      case "customer":
        cmp = name(a).localeCompare(name(b));
        break;
      case "items":
        cmp = a.itemCount - b.itemCount;
        break;
      case "status":
        cmp = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
        break;
      case "total":
        cmp = a.total - b.total;
        break;
    }
    if (cmp === 0) cmp = a.placedAt - b.placedAt;
    return cmp * dir;
  });
  return copy;
}

function csvCell(value: string | number): string {
  const s = String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function ordersToCsv(ds: IndexedDataset, orders: Order[]): string {
  const header = [
    "Order",
    "Placed at (UTC)",
    "Customer",
    "Email",
    "Country",
    "Channel",
    "Status",
    "Payment method",
    "Items",
    "Products",
    "Subtotal",
    "Discount",
    "Shipping",
    "Total",
  ];
  const rows = orders.map((o) => {
    const c = ds.customerById.get(o.customerId);
    const products = o.items
      .map((it) => `${ds.productById.get(it.productId)?.name ?? it.productId} x${it.quantity}`)
      .join("; ");
    return [
      o.id,
      new Date(o.placedAt).toISOString().replace("T", " ").slice(0, 16),
      c?.name ?? "",
      c?.email ?? "",
      COUNTRY_NAME[o.country],
      CHANNEL_LABEL[o.channel],
      STATUS_LABEL[o.status],
      o.paymentMethod,
      o.itemCount,
      products,
      o.subtotal.toFixed(2),
      o.discount.toFixed(2),
      o.shipping.toFixed(2),
      o.total.toFixed(2),
    ]
      .map(csvCell)
      .join(",");
  });
  return [header.map(csvCell).join(","), ...rows].join("\r\n");
}

export function csvFileName(ds: IndexedDataset): string {
  return `loamwell-orders-${toIsoDate(ds.lastDay)}.csv`;
}
