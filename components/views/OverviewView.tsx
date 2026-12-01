"use client";

import clsx from "clsx";
import { Package, Truck } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { useDashboard, useDataset } from "@/lib/app-state";
import { CATEGORY_LABEL } from "@/lib/data/catalog";
import { DAY_MS } from "@/lib/data/generate";
import { formatCurrency, formatCurrencyCompact, formatDate, formatDateShort, formatNumber, formatPercent } from "@/lib/format";
import {
  selectCategorySales,
  selectChannelSales,
  selectCountrySales,
  selectKpis,
  selectRevenueSeries,
  selectTopProducts,
} from "@/lib/selectors/overview";
import { selectProductSummaries } from "@/lib/selectors/products";
import { RANGE_OPTIONS, rangeOption, rangeWindows, type RangeKey } from "@/lib/selectors/range";
import { CategoryBars, CategoryTable } from "@/components/charts/CategoryBars";
import { ChannelSplit, ChannelTable } from "@/components/charts/ChannelSplit";
import { CountryList } from "@/components/charts/CountryList";
import { DataTable, ViewToggle, type ChartView } from "@/components/charts/ChartParts";
import { KpiTile } from "@/components/charts/KpiTile";
import { RevenueChart, RevenueLegend, RevenueTable } from "@/components/charts/RevenueChart";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

function windowText(start: number, end: number): string {
  const sameYear = new Date(start).getUTCFullYear() === new Date(end).getUTCFullYear();
  return `${sameYear ? formatDateShort(start) : formatDate(start)} to ${formatDate(end)}`;
}

export function OverviewView() {
  const ds = useDataset();
  const { range, setRange } = useDashboard();
  // Keep the previous render on screen (dimmed) while the new range computes.
  const shown = useDeferredValue(range);
  const stale = shown !== range;
  const opt = rangeOption(shown);

  const data = useMemo(() => {
    const { current, previous } = rangeWindows(ds, shown);
    return {
      kpis: selectKpis(ds, shown),
      revenue: selectRevenueSeries(ds, shown),
      categories: selectCategorySales(ds, shown),
      channels: selectChannelSales(ds, shown),
      countries: selectCountrySales(ds, shown, 5),
      top: selectTopProducts(ds, shown, 8),
      currentText: windowText(ds.start + current.startDay * DAY_MS, ds.start + current.endDay * DAY_MS),
      previousText: windowText(ds.start + previous.startDay * DAY_MS, ds.start + previous.endDay * DAY_MS),
    };
  }, [ds, shown]);

  const attention = useMemo(() => {
    const toShip = ds.orders.filter((o) => o.status === "paid").length;
    const products = selectProductSummaries(ds);
    return {
      toShip,
      low: products.filter((p) => p.stockStatus === "low").length,
      out: products.filter((p) => p.stockStatus === "out").length,
    };
  }, [ds]);

  const [revenueView, setRevenueView] = useState<ChartView>("chart");
  const [channelView, setChannelView] = useState<ChartView>("chart");
  const [categoryView, setCategoryView] = useState<ChartView>("chart");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description={`How Loamwell is selling. Data runs through ${formatDate(ds.lastDay)}.`}
        actions={
          <>
            <Link
              href="/orders?status=paid"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium text-ink transition-colors hover:bg-surface-2"
            >
              <Truck aria-hidden className="size-4 text-ink-2" />
              {attention.toShip} orders to ship
            </Link>
            <Link
              href="/products?stock=attention"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium text-ink transition-colors hover:bg-surface-2"
            >
              <Package aria-hidden className="size-4 text-warning-text" />
              {attention.low + attention.out} need restocking
            </Link>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <SegmentedControl<RangeKey>
          label="Date range"
          value={range}
          onChange={setRange}
          options={RANGE_OPTIONS.map((r) => ({ value: r.key, label: r.label, ariaLabel: r.phrase }))}
        />
        <p className="text-[13px] text-muted">
          <span className="font-medium text-ink-2">{data.currentText}</span>, compared with {data.previousText}
        </p>
      </div>

      <div className={clsx("space-y-4 transition-opacity duration-150", stale && "opacity-60")} aria-busy={stale}>
        <section aria-labelledby="kpi-heading">
          <h2 id="kpi-heading" className="sr-only">
            Key figures, {opt.phrase}
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            {data.kpis.map((k) => (
              <KpiTile key={k.key} kpi={k} range={opt} />
            ))}
          </div>
          <p className="mt-2.5 text-xs text-muted">
            Revenue is sales minus refunds issued in the period. Cancelled orders are left out of every figure.
          </p>
        </section>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <Card className="min-w-0 xl:col-span-2" labelledBy="revenue-heading">
            <CardHeader
              id="revenue-heading"
              title="Revenue over time"
              description={
                shown === "12m"
                  ? "Monthly revenue after refunds, against the same months a year earlier."
                  : "Daily revenue after refunds, against the matching days of the previous period."
              }
              actions={<ViewToggle value={revenueView} onChange={setRevenueView} chartName="Revenue over time" />}
            />
            <div className="px-5 pb-5 pt-4">
              {revenueView === "chart" ? (
                <>
                  <RevenueLegend range={opt} />
                  <div className="mt-3">
                    <RevenueChart data={data.revenue} range={opt} />
                  </div>
                </>
              ) : (
                <RevenueTable data={data.revenue} range={opt} />
              )}
            </div>
          </Card>

          <div className="flex min-w-0 flex-col gap-4">
            <Card className="min-w-0" labelledBy="channel-heading">
              <CardHeader
                id="channel-heading"
                title="Sales by channel"
                description="Share of order value by where the order was placed."
                actions={<ViewToggle value={channelView} onChange={setChannelView} chartName="Sales by channel" />}
              />
              <div className="px-5 pb-4 pt-5">
                {channelView === "chart" ? (
                  <ChannelSplit data={data.channels} range={opt} />
                ) : (
                  <ChannelTable data={data.channels} range={opt} />
                )}
              </div>
            </Card>

            <Card className="min-w-0 flex-1" labelledBy="country-heading">
              <CardHeader id="country-heading" title="Top countries" description="Order value by shipping country." />
              <div className="px-5 pb-5 pt-4">
                <CountryList data={data.countries} />
              </div>
            </Card>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <Card className="min-w-0" labelledBy="category-heading">
            <CardHeader
              id="category-heading"
              title="Sales by category"
              description="Item sales before discounts, ranked."
              actions={<ViewToggle value={categoryView} onChange={setCategoryView} chartName="Sales by category" />}
            />
            <div className="px-5 pb-5 pt-4">
              {data.categories.every((c) => c.sales === 0) ? (
                <EmptyState title="No sales in this period" body="Pick a longer date range to see category sales." />
              ) : categoryView === "chart" ? (
                <>
                  <CategoryBars data={data.categories} range={opt} />
                  <p className="mt-3 border-t border-line pt-3 text-[13px] text-ink-2">
                    {data.categories[0].label} leads with {formatPercent(data.categories[0].share, 0)} of item sales.{" "}
                    {data.categories[data.categories.length - 1].label} is smallest at{" "}
                    {formatPercent(data.categories[data.categories.length - 1].share, 0)}.
                  </p>
                </>
              ) : (
                <CategoryTable data={data.categories} range={opt} />
              )}
            </div>
          </Card>

          <Card className="min-w-0" labelledBy="top-heading">
            <CardHeader
              id="top-heading"
              title="Top products"
              description={`Best sellers by item sales, ${opt.phrase}.`}
              actions={
                <Link href="/products" className="rounded-md text-[13px] font-medium text-accent-text hover:underline">
                  All products
                </Link>
              }
            />
            <div className="px-5 pb-3 pt-3">
              {data.top.length === 0 ? (
                <EmptyState title="No products sold in this period" body="Pick a longer date range." />
              ) : (
                <>
                  <div className="hidden sm:block">
                    <DataTable
                      caption={`Top products, ${opt.phrase}`}
                      columns={[{ label: "Rank" }, { label: "Product" }, { label: "Units", align: "right" }, { label: "Sales", align: "right" }]}
                      rows={data.top.map((p, i) => [
                        <span key="r" className="text-muted">
                          {i + 1}
                        </span>,
                        <div key="n" className="max-w-[260px]">
                          <div className="truncate font-medium text-ink">{p.product.name}</div>
                          <div className="text-xs text-muted">{CATEGORY_LABEL[p.product.category]}</div>
                        </div>,
                        formatNumber(p.units),
                        <div key="s" className="flex items-center justify-end gap-3">
                          <div aria-hidden className="h-1.5 w-20 overflow-hidden rounded-full bg-track lg:w-28">
                            <div className="h-full rounded-full bg-series-1" style={{ width: `${Math.max(4, p.relative * 100)}%` }} />
                          </div>
                          <span className="w-16 font-semibold">{formatCurrencyCompact(p.sales)}</span>
                        </div>,
                      ])}
                    />
                  </div>
                  <ol className="divide-y divide-line sm:hidden">
                    {data.top.map((p, i) => (
                      <li key={p.product.id} className="flex items-center gap-3 py-2.5">
                        <span className="w-5 text-[13px] tabular-nums text-muted">{i + 1}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-medium text-ink">{p.product.name}</p>
                          <p className="text-xs text-muted">
                            {formatNumber(p.units)} units, {CATEGORY_LABEL[p.product.category]}
                          </p>
                        </div>
                        <span className="text-[13px] font-semibold tabular-nums text-ink">{formatCurrency(p.sales)}</span>
                      </li>
                    ))}
                  </ol>
                </>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
