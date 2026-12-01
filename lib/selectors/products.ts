import { ordersBetweenDays, type IndexedDataset } from "../data/dataset";
import type { Product } from "../data/types";

export type StockStatus = "out" | "low" | "ok";

export interface ProductSummary {
  product: Product;
  units30: number;
  sales30: number;
  unitsAllTime: number;
  stockStatus: StockStatus;
  /** Days the current stock lasts at the last-30-day sales pace. Infinity if nothing sold. */
  daysOfCover: number;
}

let cache: { ds: IndexedDataset; rows: ProductSummary[] } | null = null;

export function stockStatusOf(p: Product): StockStatus {
  if (p.stock <= 0) return "out";
  if (p.stock <= p.reorderPoint) return "low";
  return "ok";
}

export function selectProductSummaries(ds: IndexedDataset): ProductSummary[] {
  if (cache && cache.ds === ds) return cache.rows;
  const units30 = new Map<string, number>();
  const sales30 = new Map<string, number>();
  const unitsAll = new Map<string, number>();
  const last30 = ordersBetweenDays(ds, ds.days - 30, ds.days - 1);
  for (const o of ds.orders) {
    if (o.status === "cancelled") continue;
    for (const it of o.items) unitsAll.set(it.productId, (unitsAll.get(it.productId) ?? 0) + it.quantity);
  }
  for (const o of last30) {
    if (o.status === "cancelled") continue;
    for (const it of o.items) {
      units30.set(it.productId, (units30.get(it.productId) ?? 0) + it.quantity);
      sales30.set(it.productId, (sales30.get(it.productId) ?? 0) + it.quantity * it.unitPrice);
    }
  }
  const rows = ds.products.map((product) => {
    const u = units30.get(product.id) ?? 0;
    const perDay = u / 30;
    return {
      product,
      units30: u,
      sales30: sales30.get(product.id) ?? 0,
      unitsAllTime: unitsAll.get(product.id) ?? 0,
      stockStatus: stockStatusOf(product),
      daysOfCover: perDay > 0 ? product.stock / perDay : Number.POSITIVE_INFINITY,
    };
  });
  cache = { ds, rows };
  return rows;
}

export type ProductSortKey = "bestselling" | "stock" | "name" | "price";

export const PRODUCT_SORTS: { key: ProductSortKey; label: string }[] = [
  { key: "bestselling", label: "Best selling" },
  { key: "stock", label: "Lowest stock" },
  { key: "name", label: "Name" },
  { key: "price", label: "Price, high to low" },
];

export function sortProducts(rows: ProductSummary[], key: ProductSortKey): ProductSummary[] {
  const copy = [...rows];
  switch (key) {
    case "bestselling":
      return copy.sort((a, b) => b.units30 - a.units30 || a.product.name.localeCompare(b.product.name));
    case "stock":
      return copy.sort((a, b) => a.product.stock - b.product.stock || a.product.name.localeCompare(b.product.name));
    case "name":
      return copy.sort((a, b) => a.product.name.localeCompare(b.product.name));
    case "price":
      return copy.sort((a, b) => b.product.price - a.product.price || a.product.name.localeCompare(b.product.name));
  }
}
