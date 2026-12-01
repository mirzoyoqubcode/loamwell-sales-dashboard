"use client";

import clsx from "clsx";
import { useRef, type KeyboardEvent, type ReactNode } from "react";

export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  /** Accessible name when the label is an icon or abbreviation. */
  ariaLabel?: string;
  count?: number;
}

interface Props<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: SegmentOption<T>[];
  /** Accessible name of the group. */
  label: string;
  size?: "sm" | "md";
  className?: string;
  /** Let the group scroll horizontally on narrow screens instead of wrapping. */
  scroll?: boolean;
}

/** A radio group drawn as a segmented switch. Arrow keys move the selection, as with native radios. */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  label,
  size = "md",
  className,
  scroll,
}: Props<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (index + 1) % options.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (index - 1 + options.length) % options.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = options.length - 1;
    if (next < 0) return;
    e.preventDefault();
    onChange(options[next].value);
    refs.current[next]?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={clsx(
        "inline-flex max-w-full items-center gap-0.5 rounded-[10px] border border-line bg-surface-2 p-[3px]",
        scroll && "no-scrollbar overflow-x-auto",
        className,
      )}
    >
      {options.map((opt, i) => {
        const checked = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={opt.ariaLabel}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={clsx(
              "inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[7px] font-medium transition-colors",
              size === "sm" ? "h-7 px-2 text-[13px]" : "h-8 px-3 text-[13px]",
              checked
                ? "bg-surface text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)] ring-1 ring-line-strong"
                : "text-ink-2 hover:text-ink",
            )}
          >
            {opt.label}
            {opt.count !== undefined && (
              <span
                className={clsx(
                  "rounded-full px-1.5 text-[11px] tabular-nums leading-[18px]",
                  checked ? "bg-accent-soft text-accent-text" : "bg-surface-3 text-muted",
                )}
              >
                {opt.count.toLocaleString("en-US")}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
