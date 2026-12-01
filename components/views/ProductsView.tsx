"use client";

import clsx from "clsx";
import { BedDouble, CookingPot, FilterX, Flower2, Lamp, LayoutGrid, Rows3, Trees } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useDeferredValue, useMemo, useState } from "react";
import { useDataset } from "@/lib/app-state";
import { CATEGORIES, CATEGORY_LABEL } from "@/lib/data/catalog";
import type { CategoryId } from "@/lib/data/types";
import { formatCurrency, formatNumber } from "@/lib/format";
import {
  PRODUCT_SORTS,
  selectProductSummaries,
  sortProducts,
  type ProductSortKey,
  type ProductSummary,
  type StockStatus,
} from "@/lib/selectors/products";
import { StockBadge } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchField, SelectField } from "@/components/ui/Fields";
import { PageHeader } from "@/components/ui/PageHeader";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { PlainHeader, cellClass, rowClass, tableClass, theadClass } from "@/components/ui/Table";

type StockFilter = "all" | "attention" | StockStatus;

const STOCK_FILTERS: { value: StockFilter; label: string }[] = [
  { value: "all", label: "All stock levels" },
  { value: "attention", label: "Needs restocking" },
  { value: "low", label: "Low stock" },
  { value: "out", label: "Out of stock" },
  { value: "ok", label: "In stock" },
];

const CATEGORY_ICON: Record<CategoryId, typeof Lamp> = {
  kitchen: CookingPot,
  textiles: BedDouble,
  lighting: Lamp,
  decor: Flower2,
  outdoor: Trees,
};

function coverText(p: ProductSummary): string {
  if (p.stockStatus === "out") return "Out of stock";
  if (!Number.isFinite(p.daysOfCover)) return "No sales in 30 days";
  const d = Math.round(p.daysOfCover);
  return `About ${d} ${d === 1 ? "day" : "days"} of stock`;
}

/** Meter: the fill carries severity, the track is a lighter step of the same hue, the tick marks the reorder point. */
function StockMeter({ p }: { p: ProductSummary }) {
  const max = Math.max(p.product.stock, p.product.reorderPoint * 4, 1);
  const fill = (p.product.stock / max) * 100;
  const tick = (p.product.reorderPoint / max) * 100;
  const tone =
    p.stockStatus === "ok"
      ? { bar: "bg-series-1", track: "bg-track" }
      : p.stockStatus === "low"
        ? { bar: "bg-warning", track: "bg-[color-mix(in_srgb,var(--warning)_24%,var(--surface))]" }
        : { bar: "bg-critical", track: "bg-[color-mix(in_srgb,var(--critical)_18%,var(--surface))]" };
  return (
    <div
      role="meter"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={p.product.stock}
      aria-label={`Stock: ${p.product.stock} units, reorder at ${p.product.reorderPoint}`}
      className={clsx("relative h-2 w-full rounded-full", tone.track)}
    >
      <div className={clsx("h-full rounded-full", tone.bar)} style={{ width: `${Math.max(fill, p.product.stock > 0 ? 3 : 0)}%` }} />
      <div aria-hidden className="absolute -top-1 bottom-[-4px] w-[2px] rounded-full bg-ink/60" style={{ left: `calc(${tick}% - 1px)` }} />
    </div>
  );
}

export function ProductsView() {
  const params = useSearchParams();
  const stock = params.get("stock");
  const initialStock = (STOCK_FILTERS.some((s) => s.value === stock) ? stock : "all") as StockFilter;
  return <ProductsScreen key={params.toString()} initialQuery={params.get("q") ?? ""} initialStock={initialStock} />;
}

function ProductsScreen({ initialQuery, initialStock }: { initialQuery: string; initialStock: StockFilter }) {
  const ds = useDataset();
  const all = useMemo(() => selectProductSummaries(ds), [ds]);
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<CategoryId | "all">("all");
  const [stock, setStock] = useState<StockFilter>(initialStock);
  const [sort, setSort] = useState<ProductSortKey>(initialStock === "all" ? "bestselling" : "stock");
  const [view, setView] = useState<"grid" | "table">("grid");

  const q = useDeferredValue(query).trim().toLowerCase();
  const base = useMemo(
    () =>
      all.filter(
        (p) =>
          (!q || p.product.name.toLowerCase().includes(q) || p.product.sku.toLowerCase().includes(q)) &&
          (stock === "all" || (stock === "attention" ? p.stockStatus !== "ok" : p.stockStatus === stock)),
      ),
    [all, q, stock],
  );
  const counts = useMemo(() => {
    const c = { all: base.length } as Record<CategoryId | "all", number>;
    for (const cat of CATEGORIES) c[cat.id] = 0;
    for (const p of base) c[p.product.category] += 1;
    return c;
  }, [base]);
  const rows = useMemo(
    () => sortProducts(category === "all" ? base : base.filter((p) => p.product.category === category), sort),
    [base, category, sort],
  );

  const low = all.filter((p) => p.stockStatus === "low").length;
  const out = all.filter((p) => p.stockStatus === "out").length;
  const active = query !== "" || category !== "all" || stock !== "all";
  function clear() {
    setQuery("");
    setCategory("all");
    setStock("all");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        description={`${all.length} products in ${CATEGORIES.length} categories. ${low} running low and ${out} out of stock.`}
      />

      <Card as="div">
        <div className="space-y-3 border-b border-line p-4 sm:p-5">
          <SegmentedControl<CategoryId | "all">
            label="Filter by category"
            value={category}
            onChange={setCategory}
            scroll
            options={[
              { value: "all", label: "All", count: counts.all },
              ...CATEGORIES.map((c) => ({ value: c.id, label: c.label, count: counts[c.id] })),
            ]}
          />
          <div className="flex flex-wrap items-end gap-3">
            <SearchField
              label="Search products"
              placeholder="Product name or SKU"
              value={query}
              onValueChange={setQuery}
              className="min-w-[200px] flex-[1_1_240px]"
            />
            <SelectField
              label="Stock level"
              hideLabel
              value={stock}
              onChange={(e) => setStock(e.target.value as StockFilter)}
              className="w-[calc(50%-6px)] sm:w-48"
            >
              {STOCK_FILTERS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Sort by"
              hideLabel
              value={sort}
              onChange={(e) => setSort(e.target.value as ProductSortKey)}
              className="w-[calc(50%-6px)] sm:w-48"
            >
              {PRODUCT_SORTS.map((s) => (
                <option key={s.key} value={s.key}>
                  Sort: {s.label}
                </option>
              ))}
            </SelectField>
            <div className="hidden md:block">
              <SegmentedControl<"grid" | "table">
                label="Layout"
                value={view}
                onChange={setView}
                options={[
                  { value: "grid", ariaLabel: "Grid", label: <LayoutGrid aria-hidden className="size-4" /> },
                  { value: "table", ariaLabel: "Table", label: <Rows3 aria-hidden className="size-4" /> },
                ]}
              />
            </div>
            {active && (
              <Button variant="ghost" onClick={clear} icon={<FilterX aria-hidden className="size-4" />}>
                Clear filters
              </Button>
            )}
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            title="No products match these filters"
            body="Try another name, category or stock level."
            action={<Button onClick={clear}>Clear filters</Button>}
          />
        ) : view === "table" ? (
          <div className="overflow-x-auto">
            <table className={tableClass}>
              <caption className="sr-only">Products</caption>
              <thead className={theadClass}>
                <tr>
                  <PlainHeader>Product</PlainHeader>
                  <PlainHeader>Category</PlainHeader>
                  <PlainHeader align="right">Price</PlainHeader>
                  <PlainHeader align="right">Sold, 30 days</PlainHeader>
                  <PlainHeader align="right">In stock</PlainHeader>
                  <PlainHeader>Cover</PlainHeader>
                  <PlainHeader>Status</PlainHeader>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.product.id} className={rowClass}>
                    <td className={cellClass}>
                      <div className="font-medium text-ink">{p.product.name}</div>
                      <div className="text-xs text-muted">{p.product.sku}</div>
                    </td>
                    <td className={`${cellClass} whitespace-nowrap text-ink-2`}>{CATEGORY_LABEL[p.product.category]}</td>
                    <td className={`${cellClass} text-right tabular-nums text-ink`}>{formatCurrency(p.product.price)}</td>
                    <td className={`${cellClass} text-right tabular-nums text-ink-2`}>{formatNumber(p.units30)}</td>
                    <td className={`${cellClass} text-right font-semibold tabular-nums text-ink`}>{formatNumber(p.product.stock)}</td>
                    <td className={`${cellClass} whitespace-nowrap text-ink-2`}>{coverText(p)}</td>
                    <td className={cellClass}>
                      <StockBadge status={p.stockStatus} stock={p.product.stock} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3 2xl:grid-cols-4">
            {rows.map((p) => {
              const Icon = CATEGORY_ICON[p.product.category];
              return (
                <li key={p.product.id} className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
                  <div className="relative flex h-28 items-center justify-center bg-surface-2">
                    <Icon aria-hidden className="size-10 text-ink-2/40" strokeWidth={1.5} />
                    <div className="absolute left-3 top-3 rounded-md bg-surface/90 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-ink-2">
                      {p.product.sku}
                    </div>
                    {p.stockStatus !== "ok" && (
                      <div className="absolute right-3 top-3">
                        <StockBadge status={p.stockStatus} stock={p.product.stock} />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold leading-5 text-ink">{p.product.name}</h3>
                        <p className="text-xs text-muted">{CATEGORY_LABEL[p.product.category]}</p>
                      </div>
                      <p className="text-sm font-semibold tabular-nums text-ink">{formatCurrency(p.product.price)}</p>
                    </div>
                    <div className="mt-auto pt-4">
                      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
                        <p className="text-ink-2">
                          <span className="font-semibold tabular-nums text-ink">{formatNumber(p.product.stock)}</span> in stock
                        </p>
                        <p className="text-muted">Reorder at {p.product.reorderPoint}</p>
                      </div>
                      <StockMeter p={p} />
                      <p className="mt-2 text-xs text-muted">
                        {formatNumber(p.units30)} sold in the last 30 days. {coverText(p)}.
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {rows.length > 0 && (
          <p className="border-t border-line px-5 py-3 text-[13px] text-muted">
            Showing {rows.length} of {all.length} products. Stock cover uses the last 30 days of sales.
          </p>
        )}
      </Card>
    </div>
  );
}
