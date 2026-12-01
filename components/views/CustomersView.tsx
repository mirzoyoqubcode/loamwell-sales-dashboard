"use client";

import { FilterX } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDeferredValue, useMemo, useState } from "react";
import { useDataset } from "@/lib/app-state";
import { COUNTRIES, COUNTRY_NAME } from "@/lib/data/catalog";
import { DATA_NOW } from "@/lib/data/generate";
import type { CountryCode } from "@/lib/data/types";
import { formatCurrency, formatDate, formatNumber, formatRelative, initials } from "@/lib/format";
import {
  NEW_WINDOW_DAYS,
  SEGMENT_LABEL,
  VIP_SHARE,
  selectCustomerSummaries,
  sortCustomers,
  type CustomerSortKey,
  type Segment,
} from "@/lib/selectors/customers";
import { SegmentTag } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchField, SelectField } from "@/components/ui/Fields";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SortHeader, cellClass, rowClass, tableClass, theadClass } from "@/components/ui/Table";

const SEGMENTS: Segment[] = ["vip", "returning", "new"];

export function CustomersView() {
  const params = useSearchParams();
  return <CustomersScreen key={params.toString()} initialQuery={params.get("q") ?? ""} />;
}

function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-3 text-[11px] font-semibold text-ink-2"
    >
      {initials(name)}
    </span>
  );
}

function CustomersScreen({ initialQuery }: { initialQuery: string }) {
  const ds = useDataset();
  const all = useMemo(() => selectCustomerSummaries(ds), [ds]);
  const [query, setQuery] = useState(initialQuery);
  const [segment, setSegment] = useState<Segment | "all">("all");
  const [country, setCountry] = useState<CountryCode | "all">("all");
  const [sort, setSort] = useState<{ key: CustomerSortKey; dir: "asc" | "desc" }>({ key: "lifetimeValue", dir: "desc" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const q = useDeferredValue(query).trim().toLowerCase();
  const base = useMemo(
    () =>
      all.filter(
        (r) =>
          (country === "all" || r.customer.country === country) &&
          (!q ||
            r.customer.name.toLowerCase().includes(q) ||
            r.customer.email.toLowerCase().includes(q) ||
            r.customer.city.toLowerCase().includes(q)),
      ),
    [all, q, country],
  );
  const counts = useMemo(() => {
    const c: Record<Segment | "all", number> = { all: base.length, vip: 0, returning: 0, new: 0 };
    for (const r of base) c[r.segment] += 1;
    return c;
  }, [base]);
  const filtered = useMemo(() => (segment === "all" ? base : base.filter((r) => r.segment === segment)), [base, segment]);
  const sorted = useMemo(() => sortCustomers(filtered, sort), [filtered, sort]);

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, pages);
  const rows = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const totals = useMemo(() => {
    const c = { vip: 0, returning: 0, new: 0 };
    for (const r of all) c[r.segment] += 1;
    return c;
  }, [all]);

  const active = query !== "" || segment !== "all" || country !== "all";
  function clear() {
    setQuery("");
    setSegment("all");
    setCountry("all");
    setPage(1);
  }

  function onSort(key: CustomerSortKey) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: key === "name" || key === "country" || key === "segment" ? "asc" : "desc" }));
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description={`${formatNumber(all.length)} customers: ${totals.vip} VIP, ${totals.returning} returning and ${totals.new} new.`}
      />

      <Card as="div">
        <div className="space-y-3 border-b border-line p-4 sm:p-5">
          <SegmentedControl<Segment | "all">
            label="Filter by segment"
            value={segment}
            onChange={(v) => {
              setSegment(v);
              setPage(1);
            }}
            scroll
            options={[
              { value: "all", label: "All", count: counts.all },
              ...SEGMENTS.map((s) => ({ value: s, label: SEGMENT_LABEL[s], count: counts[s] })),
            ]}
          />
          <div className="flex flex-wrap items-end gap-3">
            <SearchField
              label="Search customers"
              placeholder="Name, email or city"
              value={query}
              onValueChange={(v) => {
                setQuery(v);
                setPage(1);
              }}
              className="min-w-[220px] flex-[1_1_280px]"
            />
            <SelectField
              label="Country"
              hideLabel
              value={country}
              onChange={(e) => {
                setCountry(e.target.value as CountryCode | "all");
                setPage(1);
              }}
              className="w-full sm:w-52"
            >
              <option value="all">All countries</option>
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </SelectField>
            {active && (
              <Button variant="ghost" onClick={clear} icon={<FilterX aria-hidden className="size-4" />}>
                Clear filters
              </Button>
            )}
          </div>
          <p className="text-xs text-muted">
            VIP: the top {Math.round(VIP_SHARE * 100)}% by lifetime value. New: first order in the last {NEW_WINDOW_DAYS} days, or only one
            order so far. Returning: everyone else. Lifetime value leaves out refunded and cancelled orders.
          </p>
        </div>

        {sorted.length === 0 ? (
          <EmptyState
            title="No customers match these filters"
            body="Try another name, segment or country."
            action={<Button onClick={clear}>Clear filters</Button>}
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className={tableClass}>
                <caption className="sr-only">Customers</caption>
                <thead className={theadClass}>
                  <tr>
                    <SortHeader label="Customer" sortKey="name" sort={sort} onSort={onSort} />
                    <SortHeader label="Location" sortKey="country" sort={sort} onSort={onSort} className="hidden lg:table-cell" />
                    <SortHeader label="Orders" sortKey="orders" sort={sort} onSort={onSort} align="right" />
                    <SortHeader label="Lifetime value" sortKey="lifetimeValue" sort={sort} onSort={onSort} align="right" />
                    <SortHeader label="Last order" sortKey="lastOrderAt" sort={sort} onSort={onSort} />
                    <SortHeader label="Segment" sortKey="segment" sort={sort} onSort={onSort} />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.customer.id} className={`${rowClass} transition-colors hover:bg-surface-2`}>
                      <td className={`${cellClass} max-w-[280px]`}>
                        <div className="flex items-center gap-3">
                          <Avatar name={r.customer.name} />
                          <div className="min-w-0">
                            <Link
                              href={`/orders?q=${encodeURIComponent(r.customer.email)}`}
                              className="block truncate rounded font-medium text-ink underline-offset-2 hover:underline"
                              title={`See orders from ${r.customer.name}`}
                            >
                              {r.customer.name}
                            </Link>
                            <div className="truncate text-xs text-muted">{r.customer.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className={`${cellClass} hidden whitespace-nowrap text-ink-2 lg:table-cell`}>
                        {r.customer.city}, {COUNTRY_NAME[r.customer.country]}
                      </td>
                      <td className={`${cellClass} text-right tabular-nums text-ink-2`}>{formatNumber(r.orders)}</td>
                      <td className={`${cellClass} text-right font-semibold tabular-nums text-ink`}>{formatCurrency(r.lifetimeValue)}</td>
                      <td className={`${cellClass} whitespace-nowrap`}>
                        <div className="tabular-nums text-ink">{formatDate(r.lastOrderAt)}</div>
                        <div className="text-xs text-muted">{formatRelative(r.lastOrderAt, DATA_NOW)}</div>
                      </td>
                      <td className={cellClass}>
                        <SegmentTag segment={r.segment} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-line md:hidden">
              {rows.map((r) => (
                <li key={r.customer.id}>
                  <Link
                    href={`/orders?q=${encodeURIComponent(r.customer.email)}`}
                    className="flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-surface-2"
                  >
                    <Avatar name={r.customer.name} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-ink">{r.customer.name}</span>
                        <span className="text-sm font-semibold tabular-nums text-ink">{formatCurrency(r.lifetimeValue)}</span>
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {r.customer.city}, {COUNTRY_NAME[r.customer.country]}
                      </span>
                      <span className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="text-xs text-muted">
                          {formatNumber(r.orders)} {r.orders === 1 ? "order" : "orders"}, last order {formatRelative(r.lastOrderAt, DATA_NOW).toLowerCase()}
                        </span>
                        <SegmentTag segment={r.segment} />
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            <Pagination
              page={currentPage}
              pageSize={pageSize}
              total={sorted.length}
              noun="customers"
              onPage={(p) => setPage(Math.max(1, Math.min(pages, p)))}
              onPageSize={(s) => {
                setPageSize(s);
                setPage(1);
              }}
            />
          </>
        )}
      </Card>
    </div>
  );
}
