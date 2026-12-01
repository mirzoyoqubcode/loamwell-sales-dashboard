import { DATA_NOW, DAY_MS } from "../data/generate";
import type { IndexedDataset } from "../data/dataset";
import type { Customer, Order } from "../data/types";

export type Segment = "vip" | "returning" | "new";

export const SEGMENT_LABEL: Record<Segment, string> = {
  vip: "VIP",
  returning: "Returning",
  new: "New",
};

/** Share of customers, by lifetime value, tagged VIP. */
export const VIP_SHARE = 0.08;
/** A customer whose first order is this recent counts as new. */
export const NEW_WINDOW_DAYS = 90;

export interface CustomerSummary {
  customer: Customer;
  orders: number;
  lifetimeValue: number;
  averageOrder: number;
  firstOrderAt: number;
  lastOrderAt: number;
  segment: Segment;
  orderIds: string[];
}

let cache: { ds: IndexedDataset; rows: CustomerSummary[]; byId: Map<string, CustomerSummary> } | null = null;

export function selectCustomerSummaries(ds: IndexedDataset): CustomerSummary[] {
  return build(ds).rows;
}

export function selectCustomerSummary(ds: IndexedDataset, id: string): CustomerSummary | undefined {
  return build(ds).byId.get(id);
}

function build(ds: IndexedDataset) {
  if (cache && cache.ds === ds) return cache;
  const byCustomer = new Map<string, Order[]>();
  for (const o of ds.orders) {
    const list = byCustomer.get(o.customerId);
    if (list) list.push(o);
    else byCustomer.set(o.customerId, [o]);
  }

  const partial = ds.customers.map((customer) => {
    const orders = byCustomer.get(customer.id) ?? [];
    const kept = orders.filter((o) => o.status !== "cancelled" && o.status !== "refunded");
    const counted = orders.filter((o) => o.status !== "cancelled");
    const lifetimeValue = kept.reduce((s, o) => s + o.total, 0);
    return {
      customer,
      orders: counted.length,
      lifetimeValue,
      averageOrder: counted.length ? counted.reduce((s, o) => s + o.total, 0) / counted.length : 0,
      firstOrderAt: orders[0]?.placedAt ?? customer.joinedAt,
      lastOrderAt: orders[orders.length - 1]?.placedAt ?? customer.joinedAt,
      orderIds: orders.map((o) => o.id),
    };
  });

  const sortedLtv = partial.map((p) => p.lifetimeValue).sort((a, b) => b - a);
  const vipThreshold = sortedLtv[Math.max(0, Math.floor(sortedLtv.length * VIP_SHARE) - 1)] ?? Infinity;
  const newSince = DATA_NOW - NEW_WINDOW_DAYS * DAY_MS;

  const rows: CustomerSummary[] = partial.map((p) => {
    let segment: Segment = "returning";
    if (p.lifetimeValue >= vipThreshold) segment = "vip";
    else if (p.orders <= 1 || p.firstOrderAt >= newSince) segment = "new";
    return { ...p, segment };
  });

  cache = { ds, rows, byId: new Map(rows.map((r) => [r.customer.id, r])) };
  return cache;
}

export type CustomerSortKey = "name" | "country" | "orders" | "lifetimeValue" | "lastOrderAt" | "segment";

const SEGMENT_RANK: Record<Segment, number> = { vip: 0, returning: 1, new: 2 };

export function sortCustomers(
  rows: CustomerSummary[],
  sort: { key: CustomerSortKey; dir: "asc" | "desc" },
): CustomerSummary[] {
  const dir = sort.dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    let cmp = 0;
    switch (sort.key) {
      case "name":
        cmp = a.customer.name.localeCompare(b.customer.name);
        break;
      case "country":
        cmp = a.customer.country.localeCompare(b.customer.country);
        break;
      case "orders":
        cmp = a.orders - b.orders;
        break;
      case "lifetimeValue":
        cmp = a.lifetimeValue - b.lifetimeValue;
        break;
      case "lastOrderAt":
        cmp = a.lastOrderAt - b.lastOrderAt;
        break;
      case "segment":
        cmp = SEGMENT_RANK[a.segment] - SEGMENT_RANK[b.segment];
        break;
    }
    if (cmp === 0) cmp = a.customer.name.localeCompare(b.customer.name);
    return cmp * dir;
  });
}
