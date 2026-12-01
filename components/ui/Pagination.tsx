"use client";

import clsx from "clsx";
import { ChevronLeft, ChevronRight } from "lucide-react";

function pageWindow(page: number, pages: number): (number | "gap")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set([1, pages, page - 1, page, page + 1]);
  const list = [...set].filter((p) => p >= 1 && p <= pages).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  list.forEach((p, i) => {
    if (i > 0 && p - list[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

export function Pagination({
  page,
  pageSize,
  total,
  onPage,
  onPageSize,
  noun,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  noun: string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-line px-5 py-3">
      <div className="flex items-center gap-3 text-[13px] text-muted">
        <p aria-live="polite">
          Showing <span className="font-medium tabular-nums text-ink">{from.toLocaleString("en-US")}</span> to{" "}
          <span className="font-medium tabular-nums text-ink">{to.toLocaleString("en-US")}</span> of{" "}
          <span className="font-medium tabular-nums text-ink">{total.toLocaleString("en-US")}</span> {noun}
        </p>
        <label className="hidden items-center gap-2 sm:flex">
          <span className="sr-only">Rows per page</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSize(Number(e.target.value))}
            className="h-8 rounded-lg border border-line-strong bg-surface px-2 text-[13px] text-ink"
          >
            {[10, 25, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n} per page
              </option>
            ))}
          </select>
        </label>
      </div>
      <nav aria-label={`${noun} pages`} className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPage(page - 1)}
          disabled={page <= 1}
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[13px] font-medium text-ink-2 hover:bg-surface-2 hover:text-ink disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <ChevronLeft aria-hidden className="size-4" />
          Previous
        </button>
        <ul className="hidden items-center gap-1 md:flex">
          {pageWindow(page, pages).map((p, i) =>
            p === "gap" ? (
              <li key={`gap-${i}`} aria-hidden className="px-1 text-muted">
                ...
              </li>
            ) : (
              <li key={p}>
                <button
                  type="button"
                  onClick={() => onPage(p)}
                  aria-current={p === page ? "page" : undefined}
                  aria-label={`Page ${p}`}
                  className={clsx(
                    "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[13px] tabular-nums transition-colors",
                    p === page ? "bg-accent font-semibold text-accent-ink" : "text-ink-2 hover:bg-surface-2 hover:text-ink",
                  )}
                >
                  {p}
                </button>
              </li>
            ),
          )}
        </ul>
        <p className="px-2 text-[13px] tabular-nums text-muted md:hidden">
          {page} of {pages}
        </p>
        <button
          type="button"
          onClick={() => onPage(page + 1)}
          disabled={page >= pages}
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[13px] font-medium text-ink-2 hover:bg-surface-2 hover:text-ink disabled:opacity-40 disabled:hover:bg-transparent"
        >
          Next
          <ChevronRight aria-hidden className="size-4" />
        </button>
      </nav>
    </div>
  );
}
