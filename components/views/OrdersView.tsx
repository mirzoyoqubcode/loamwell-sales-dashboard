"use client";

import { Download, FilterX } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useDeferredValue, useMemo, useState } from "react";
import { useDataset } from "@/lib/app-state";
import { CHANNELS, CHANNEL_LABEL, STATUSES, STATUS_LABEL } from "@/lib/data/catalog";
import type { Channel, Order, OrderStatus } from "@/lib/data/types";
import { formatCurrency, formatDate, formatNumber, formatTime, toIsoDate } from "@/lib/format";
import {
  DATE_PRESETS,
  DEFAULT_ORDER_FILTERS,
  csvFileName,
  filterOrdersExceptStatus,
  ordersToCsv,
  sortOrders,
  statusCounts,
  type DatePreset,
  type OrderFilters,
  type OrderSortKey,
  type SortState,
} from "@/lib/selectors/orders";
import { StatusChip } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchField, SelectField, inputClass } from "@/components/ui/Fields";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { PlainHeader, SortHeader, cellClass, rowClass, tableClass, theadClass } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";
import { OrderDrawer } from "./OrderDrawer";

function isStatus(v: string | null): v is OrderStatus {
  return !!v && (STATUSES as string[]).includes(v);
}

function downloadText(filename: string, text: string) {
  // BOM so spreadsheet apps read the file as UTF-8.
  const blob = new Blob(["﻿", text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Reads deep-link params once (from the top bar search or overview shortcuts), then hands over to local state. */
export function OrdersView() {
  const params = useSearchParams();
  const status = params.get("status");
  return (
    <OrdersScreen
      key={params.toString()}
      initial={{
        ...DEFAULT_ORDER_FILTERS,
        status: isStatus(status) ? status : "all",
        query: params.get("q") ?? "",
      }}
      initialOrderId={params.get("order")}
    />
  );
}

function OrdersScreen({ initial, initialOrderId }: { initial: OrderFilters; initialOrderId: string | null }) {
  const ds = useDataset();
  const toast = useToast();
  const [filters, setFilters] = useState<OrderFilters>(initial);
  const [sort, setSort] = useState<SortState<OrderSortKey>>({ key: "placedAt", dir: "desc" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialOrderId && ds.orderById.has(initialOrderId) ? initialOrderId : null,
  );
  const [drawerOpen, setDrawerOpen] = useState(selectedId !== null);

  const query = useDeferredValue(filters.query);
  const { channel, datePreset, from, to } = filters;
  const base = useMemo(
    () => filterOrdersExceptStatus(ds, { query, channel, datePreset, from, to, status: "all" }),
    [ds, query, channel, datePreset, from, to],
  );
  const counts = useMemo(() => statusCounts(base), [base]);
  const filtered = useMemo(
    () => (filters.status === "all" ? base : base.filter((o) => o.status === filters.status)),
    [base, filters.status],
  );
  const sorted = useMemo(() => sortOrders(ds, filtered, sort), [ds, filtered, sort]);

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, pages);
  const rows = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const update = useCallback(<K extends keyof OrderFilters>(key: K, value: OrderFilters[K]) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  }, []);

  const active =
    filters.query !== "" ||
    filters.status !== "all" ||
    filters.channel !== "all" ||
    filters.datePreset !== "all";

  function onSort(key: OrderSortKey) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: key === "customer" || key === "status" ? "asc" : "desc" }));
    setPage(1);
  }

  function openOrder(o: Order) {
    setSelectedId(o.id);
    setDrawerOpen(true);
  }

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  function exportCsv() {
    if (sorted.length === 0) return;
    const name = csvFileName(ds);
    downloadText(name, ordersToCsv(ds, sorted));
    toast(`Exported ${formatNumber(sorted.length)} ${sorted.length === 1 ? "order" : "orders"} to ${name}`);
  }

  const selected = selectedId ? ds.orderById.get(selectedId) ?? null : null;
  const minDate = toIsoDate(ds.start);
  const maxDate = toIsoDate(ds.lastDay);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders"
        description={`${formatNumber(ds.orders.length)} orders placed between ${formatDate(ds.start)} and ${formatDate(ds.lastDay)}.`}
        actions={
          <Button
            variant="primary"
            onClick={exportCsv}
            disabled={sorted.length === 0}
            icon={<Download aria-hidden className="size-4" />}
          >
            Export CSV
            <span className="sr-only">, {formatNumber(sorted.length)} orders in the current view</span>
          </Button>
        }
      />

      <Card as="div">
        <div className="space-y-3 border-b border-line p-4 sm:p-5">
          <SegmentedControl<OrderStatus | "all">
            label="Filter by status"
            value={filters.status}
            onChange={(v) => update("status", v)}
            scroll
            className="w-full sm:w-auto"
            options={[
              { value: "all", label: "All", count: counts.all },
              ...STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s], count: counts[s] })),
            ]}
          />
          <div className="flex flex-wrap items-end gap-3">
            <SearchField
              label="Search orders"
              placeholder="Order number, customer or product"
              value={filters.query}
              onValueChange={(v) => update("query", v)}
              className="min-w-[220px] flex-[1_1_280px]"
            />
            <SelectField
              label="Channel"
              hideLabel
              value={filters.channel}
              onChange={(e) => update("channel", e.target.value as Channel | "all")}
              className="w-[calc(50%-6px)] sm:w-44"
            >
              <option value="all">All channels</option>
              {CHANNELS.map((c) => (
                <option key={c} value={c}>
                  {CHANNEL_LABEL[c]}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Date"
              hideLabel
              value={filters.datePreset}
              onChange={(e) => update("datePreset", e.target.value as DatePreset)}
              className="w-[calc(50%-6px)] sm:w-44"
            >
              {DATE_PRESETS.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </SelectField>
            {filters.datePreset === "custom" && (
              <div className="flex w-full flex-wrap items-end gap-3 sm:w-auto">
                <label className="flex flex-1 flex-col gap-1 sm:flex-none">
                  <span className="text-xs font-medium text-ink-2">From</span>
                  <input
                    type="date"
                    min={minDate}
                    max={filters.to || maxDate}
                    value={filters.from}
                    onChange={(e) => update("from", e.target.value)}
                    className={`${inputClass} sm:w-40`}
                  />
                </label>
                <label className="flex flex-1 flex-col gap-1 sm:flex-none">
                  <span className="text-xs font-medium text-ink-2">To</span>
                  <input
                    type="date"
                    min={filters.from || minDate}
                    max={maxDate}
                    value={filters.to}
                    onChange={(e) => update("to", e.target.value)}
                    className={`${inputClass} sm:w-40`}
                  />
                </label>
              </div>
            )}
            {active && (
              <Button
                variant="ghost"
                onClick={() => {
                  setFilters(DEFAULT_ORDER_FILTERS);
                  setPage(1);
                }}
                icon={<FilterX aria-hidden className="size-4" />}
              >
                Clear filters
              </Button>
            )}
          </div>
        </div>

        {sorted.length === 0 ? (
          <EmptyState
            title="No orders match these filters"
            body="Try a different search term, status or date range."
            action={
              <Button
                onClick={() => {
                  setFilters(DEFAULT_ORDER_FILTERS);
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <>
            {/* Table from md up */}
            <div className="hidden overflow-x-auto md:block">
              <table className={tableClass}>
                <caption className="sr-only">
                  Orders, sorted by {sort.key === "placedAt" ? "date" : sort.key}, {sort.dir === "asc" ? "ascending" : "descending"}
                </caption>
                <thead className={theadClass}>
                  <tr>
                    <SortHeader label="Order" sortKey="id" sort={sort} onSort={onSort} />
                    <SortHeader label="Date" sortKey="placedAt" sort={sort} onSort={onSort} />
                    <SortHeader label="Customer" sortKey="customer" sort={sort} onSort={onSort} />
                    <PlainHeader className="hidden lg:table-cell">Channel</PlainHeader>
                    <SortHeader label="Items" sortKey="items" sort={sort} onSort={onSort} align="right" />
                    <SortHeader label="Status" sortKey="status" sort={sort} onSort={onSort} />
                    <SortHeader label="Total" sortKey="total" sort={sort} onSort={onSort} align="right" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((o) => {
                    const c = ds.customerById.get(o.customerId);
                    return (
                      <tr
                        key={o.id}
                        onClick={() => openOrder(o)}
                        className={`${rowClass} cursor-pointer transition-colors hover:bg-surface-2`}
                      >
                        <td className={cellClass}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openOrder(o);
                            }}
                            className="rounded font-semibold text-ink underline-offset-2 hover:underline"
                            aria-label={`Open order ${o.id}`}
                          >
                            {o.id}
                          </button>
                        </td>
                        <td className={`${cellClass} whitespace-nowrap`}>
                          <div className="tabular-nums text-ink">{formatDate(o.placedAt)}</div>
                          <div className="text-xs tabular-nums text-muted">{formatTime(o.placedAt)}</div>
                        </td>
                        <td className={`${cellClass} max-w-[240px]`}>
                          <div className="truncate text-ink">{c?.name}</div>
                          <div className="truncate text-xs text-muted">{c?.email}</div>
                        </td>
                        <td className={`${cellClass} hidden whitespace-nowrap text-ink-2 lg:table-cell`}>{CHANNEL_LABEL[o.channel]}</td>
                        <td className={`${cellClass} text-right tabular-nums text-ink-2`}>{o.itemCount}</td>
                        <td className={cellClass}>
                          <StatusChip status={o.status} />
                        </td>
                        <td className={`${cellClass} text-right font-semibold tabular-nums text-ink`}>{formatCurrency(o.total, true)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Cards below md */}
            <ul className="divide-y divide-line md:hidden">
              {rows.map((o) => {
                const c = ds.customerById.get(o.customerId);
                return (
                  <li key={o.id}>
                    <button
                      type="button"
                      onClick={() => openOrder(o)}
                      className="flex w-full flex-col gap-1.5 px-4 py-3.5 text-left transition-colors hover:bg-surface-2"
                    >
                      <span className="flex w-full items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-ink">{o.id}</span>
                        <span className="text-sm font-semibold tabular-nums text-ink">{formatCurrency(o.total, true)}</span>
                      </span>
                      <span className="block truncate text-[13px] text-ink-2">
                        {c?.name}, {o.itemCount} {o.itemCount === 1 ? "item" : "items"}
                      </span>
                      <span className="flex w-full items-center justify-between gap-3">
                        <span className="text-xs tabular-nums text-muted">
                          {formatDate(o.placedAt)}, {formatTime(o.placedAt)}
                        </span>
                        <StatusChip status={o.status} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <Pagination
              page={currentPage}
              pageSize={pageSize}
              total={sorted.length}
              noun="orders"
              onPage={(p) => setPage(Math.max(1, Math.min(pages, p)))}
              onPageSize={(s) => {
                setPageSize(s);
                setPage(1);
              }}
            />
          </>
        )}
      </Card>

      <OrderDrawer order={selected} open={drawerOpen && selected !== null} onClose={closeDrawer} />
    </div>
  );
}
