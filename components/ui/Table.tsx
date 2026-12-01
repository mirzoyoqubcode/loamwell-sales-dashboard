"use client";

import clsx from "clsx";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { ReactNode } from "react";

export function SortHeader<K extends string>({
  label,
  sortKey,
  sort,
  onSort,
  align = "left",
  className,
}: {
  label: string;
  sortKey: K;
  sort: { key: K; dir: "asc" | "desc" };
  onSort: (key: K) => void;
  align?: "left" | "right";
  className?: string;
}) {
  const active = sort.key === sortKey;
  const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th
      scope="col"
      aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
      className={clsx("px-3 py-0 first:pl-5 last:pr-5", align === "right" && "text-right", className)}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={clsx(
          "-mx-1.5 inline-flex h-9 items-center gap-1 rounded-md px-1.5 text-xs font-semibold transition-colors hover:text-ink",
          active ? "text-ink" : "text-muted",
          align === "right" && "flex-row-reverse",
        )}
      >
        {label}
        <Icon aria-hidden className={clsx("size-3.5", active ? "opacity-100" : "opacity-50")} />
      </button>
    </th>
  );
}

export function PlainHeader({
  children,
  align = "left",
  className,
}: {
  children: ReactNode;
  align?: "left" | "right";
  className?: string;
}) {
  return (
    <th
      scope="col"
      className={clsx(
        "h-9 px-3 text-xs font-semibold text-muted first:pl-5 last:pr-5",
        align === "right" && "text-right",
        className,
      )}
    >
      {children}
    </th>
  );
}

export const tableClass = "w-full border-collapse text-left text-[13px]";
export const theadClass = "border-b border-line bg-surface-2";
export const rowClass = "border-b border-line last:border-b-0";
export const cellClass = "px-3 py-3 first:pl-5 last:pr-5 align-middle";
