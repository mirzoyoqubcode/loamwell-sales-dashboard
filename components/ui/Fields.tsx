"use client";

import clsx from "clsx";
import { ChevronDown, Search, X } from "lucide-react";
import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";

export const inputClass =
  "h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-muted transition-colors hover:border-[color-mix(in_srgb,var(--ink)_30%,var(--line-strong))] focus-visible:border-focus focus-visible:outline-2 focus-visible:outline-offset-0";

export const SearchField = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
    value: string;
    onValueChange: (v: string) => void;
    label: string;
  }
>(function SearchField({ value, onValueChange, label, className, ...rest }, ref) {
  return (
    <div className={clsx("relative", className)}>
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input
        ref={ref}
        type="search"
        aria-label={label}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        className={clsx(inputClass, "pl-9 pr-9 [&::-webkit-search-cancel-button]:appearance-none")}
        {...rest}
      />
      {value && (
        <button
          type="button"
          onClick={() => onValueChange("")}
          aria-label="Clear search"
          className="absolute right-1.5 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-ink"
        >
          <X aria-hidden className="size-3.5" />
        </button>
      )}
    </div>
  );
});

export function SelectField({
  label,
  hideLabel,
  className,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string; hideLabel?: boolean; children: ReactNode }) {
  return (
    <label className={clsx("flex flex-col gap-1", className)}>
      <span className={clsx("text-xs font-medium text-ink-2", hideLabel && "sr-only")}>{label}</span>
      <span className="relative block">
        <select
          className={clsx(inputClass, "appearance-none pr-8")}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
      </span>
    </label>
  );
}
