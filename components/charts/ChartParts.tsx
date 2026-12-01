"use client";

import clsx from "clsx";
import { ChartColumn, Table2 } from "lucide-react";
import type { ReactNode } from "react";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

/** Chart chrome tokens (from the dataviz reference palette, see globals.css). */
export const CHART = {
  grid: "var(--grid)",
  axis: "var(--axis)",
  axisText: "var(--axis-text)",
  surface: "var(--surface)",
  series1: "var(--series-1)",
  series2: "var(--series-2)",
  series3: "var(--series-3)",
  prev: "var(--series-prev)",
  wash: "var(--series-1-wash)",
  font: 12,
} as const;

export const axisTick = { fill: CHART.axisText, fontSize: CHART.font };

/** Tooltip shell: values lead (strong), labels follow (muted). Line keys, not boxes. */
export function TooltipCard({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="min-w-44 rounded-xl border border-line bg-surface px-3 py-2.5 text-[13px] shadow-pop">
      <p className="mb-1.5 text-xs text-muted">{title}</p>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

export function TooltipRow({
  color,
  value,
  label,
  keyShape = "line",
}: {
  color?: string;
  value: ReactNode;
  label: ReactNode;
  keyShape?: "line" | "none";
}) {
  return (
    <div className="flex items-center gap-2">
      {keyShape === "line" && color && (
        <svg aria-hidden width="12" height="4" className="shrink-0">
          <line x1="1" y1="2" x2="11" y2="2" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )}
      <span className="font-semibold tabular-nums text-ink">{value}</span>
      <span className="text-muted">{label}</span>
    </div>
  );
}

/** Legend key that mirrors the mark: a short line for line series, a small rect for bars and areas. */
export function LegendKey({ color, shape }: { color: string; shape: "line" | "rect" }) {
  return shape === "line" ? (
    <svg aria-hidden width="16" height="4" className="swatch shrink-0">
      <line x1="1" y1="2" x2="15" y2="2" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  ) : (
    <svg aria-hidden width="10" height="10" className="swatch shrink-0">
      <rect width="10" height="10" rx="2.5" fill={color} />
    </svg>
  );
}

export type ChartView = "chart" | "table";

export function ViewToggle({ value, onChange, chartName }: { value: ChartView; onChange: (v: ChartView) => void; chartName: string }) {
  return (
    <SegmentedControl
      size="sm"
      label={`${chartName}: chart or table`}
      value={value}
      onChange={onChange}
      options={[
        { value: "chart", ariaLabel: "Chart view", label: <ChartColumn aria-hidden className="size-4" /> },
        { value: "table", ariaLabel: "Table view", label: <Table2 aria-hidden className="size-4" /> },
      ]}
    />
  );
}

/** Compact data table used as the accessible twin of every chart. */
export function DataTable({
  caption,
  columns,
  rows,
  className,
}: {
  caption: string;
  columns: { label: string; align?: "left" | "right" }[];
  rows: ReactNode[][];
  className?: string;
}) {
  return (
    <div className={clsx("overflow-x-auto", className)}>
      <table className="w-full border-collapse text-left text-[13px]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line">
            {columns.map((c) => (
              <th
                key={c.label}
                scope="col"
                className={clsx(
                  "whitespace-nowrap px-3 pb-2 text-xs font-semibold text-muted first:pl-0 last:pr-0",
                  c.align === "right" && "text-right",
                )}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-line last:border-b-0">
              {r.map((cell, j) => (
                <td
                  key={j}
                  className={clsx(
                    "whitespace-nowrap px-3 py-2 tabular-nums text-ink first:pl-0 last:pr-0",
                    columns[j]?.align === "right" && "text-right",
                  )}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Rounds up to a clean axis maximum and returns evenly spaced ticks. */
export function niceTicks(max: number, count = 4): { max: number; ticks: number[] } {
  if (max <= 0) return { max: 1, ticks: [0, 1] };
  const raw = max / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const top = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= top + step / 2; v += step) ticks.push(Math.round(v * 100) / 100);
  return { max: top, ticks };
}

/** Dot renderer that marks only the last point (the "now" of a series), with a surface ring. */
export function endDot(last: number, color: string) {
  return function EndDot(props: { index?: number; cx?: number; cy?: number }) {
    if (props.index !== last || props.cx == null || props.cy == null) return null;
    return <circle cx={props.cx} cy={props.cy} r={4} fill={color} stroke={CHART.surface} strokeWidth={2} />;
  };
}
