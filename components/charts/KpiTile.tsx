"use client";

import clsx from "clsx";
import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { Line, LineChart, ResponsiveContainer, Tooltip, YAxis } from "recharts";
import type { Kpi } from "@/lib/selectors/overview";
import type { RangeOption } from "@/lib/selectors/range";
import { formatChange, formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { CHART, endDot } from "./ChartParts";

export function formatKpiValue(kpi: Pick<Kpi, "format" | "key">, v: number): string {
  if (kpi.format === "percent") return formatPercent(v);
  if (kpi.format === "number") return formatNumber(v);
  return formatCurrency(v, kpi.key === "aov");
}

interface SparkTooltipArgs {
  active?: boolean;
  payload?: readonly { payload?: { label: string; value: number } }[];
}

function SparkTooltip({ active, payload, kpi }: SparkTooltipArgs & { kpi: Kpi }) {
  const p = payload?.[0]?.payload;
  if (!active || !p) return null;
  return (
    <div className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs shadow-pop">
      <p className="font-semibold tabular-nums text-ink">{formatKpiValue(kpi, p.value)}</p>
      <p className="text-muted">{p.label}</p>
    </div>
  );
}

/** Trend in the de-emphasis gray, with the latest bucket marked in the accent. */
function Sparkline({ kpi }: { kpi: Kpi }) {
  const last = kpi.spark.length - 1;
  const values = kpi.spark.map((s) => s.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = (max - min) * 0.15 || 1;
  return (
    <div className="h-11 w-full" aria-hidden>
      <ResponsiveContainer width="100%" height={44}>
        <LineChart data={kpi.spark} margin={{ top: 6, right: 6, bottom: 6, left: 6 }}>
          <YAxis hide domain={[min - pad, max + pad]} />
          <Tooltip
            cursor={{ stroke: CHART.axis, strokeWidth: 1 }}
            content={(props) => <SparkTooltip active={props.active} payload={props.payload} kpi={kpi} />}
            isAnimationActive={false}
            allowEscapeViewBox={{ x: false, y: true }}
            offset={12}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke="var(--series-prev)"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            dot={endDot(last, CHART.series1)}
            activeDot={{ r: 4, fill: "var(--ink-2)", stroke: CHART.surface, strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function KpiTile({ kpi, range }: { kpi: Kpi; range: RangeOption }) {
  const finite = Number.isFinite(kpi.change);
  const flat = finite && Math.abs(kpi.change) < 0.0005;
  const up = kpi.change > 0;
  const good = flat ? null : up === kpi.upIsGood;
  const Icon = flat ? Minus : up ? TrendingUp : TrendingDown;
  const direction = flat ? "unchanged" : up ? "up" : "down";

  return (
    <div className="flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <h3 className="text-[13px] font-medium text-ink-2">{kpi.label}</h3>
      <p className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.02em] text-ink sm:text-[28px]">{formatKpiValue(kpi, kpi.value)}</p>
      <p className="mt-2.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs sm:text-[13px]">
        <span
          className={clsx(
            "inline-flex items-center gap-1 font-semibold tabular-nums",
            good === null ? "text-ink-2" : good ? "text-good-text" : "text-bad-text",
          )}
        >
          <Icon aria-hidden className="size-4" strokeWidth={2.25} />
          <span className="sr-only">{direction}</span>
          {formatChange(kpi.change)}
        </span>
        <span className="text-muted">
          vs {range.previousPhrase} ({formatKpiValue(kpi, kpi.previous)})
        </span>
      </p>
      <div className="mt-auto pt-3">
        <Sparkline kpi={kpi} />
        {kpi.spark.length > 1 && (
          <p className="sr-only">
            Trend: {formatKpiValue(kpi, kpi.spark[0].value)} in {kpi.spark[0].label}, {" "}
            {formatKpiValue(kpi, kpi.spark[kpi.spark.length - 1].value)} in {kpi.spark[kpi.spark.length - 1].label}.
          </p>
        )}
      </div>
    </div>
  );
}
