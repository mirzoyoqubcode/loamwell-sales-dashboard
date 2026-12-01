"use client";

import { useState } from "react";
import { Area, AreaChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { RevenuePoint } from "@/lib/selectors/overview";
import { pctChange, type RangeOption } from "@/lib/selectors/range";
import { formatChange, formatCurrency, formatCurrencyCompact } from "@/lib/format";
import { CHART, DataTable, LegendKey, TooltipCard, TooltipRow, axisTick, endDot, niceTicks } from "./ChartParts";

const MARGIN = { top: 12, right: 8, bottom: 0, left: 0 };
const X_AXIS_HEIGHT = 28;

function axisMoney(v: number, compact: boolean): string {
  return compact ? formatCurrencyCompact(v) : formatCurrency(v);
}

interface TooltipArgs {
  active?: boolean;
  payload?: readonly { payload?: RevenuePoint }[];
}

function RevenueTooltip({ active, payload }: TooltipArgs) {
  const p = payload?.[0]?.payload;
  if (!active || !p) return null;
  const change = pctChange(p.current, p.previous);
  return (
    <TooltipCard title={p.label}>
      <TooltipRow color={CHART.series1} value={formatCurrency(p.current)} label="Revenue" />
      <TooltipRow color={CHART.prev} value={formatCurrency(p.previous)} label={p.previousLabel} />
      <p className="pt-1 text-xs text-muted">
        Change: {formatChange(change)}
      </p>
    </TooltipCard>
  );
}

export function RevenueLegend({ range }: { range: RangeOption }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-ink-2">
      <li className="flex items-center gap-2">
        <LegendKey color={CHART.series1} shape="line" />
        {range.phrase.charAt(0).toUpperCase() + range.phrase.slice(1)}
      </li>
      <li className="flex items-center gap-2">
        <LegendKey color={CHART.prev} shape="line" />
        {range.previousPhrase.charAt(0).toUpperCase() + range.previousPhrase.slice(1)}
      </li>
    </ul>
  );
}

export function RevenueChart({ data, range }: { data: RevenuePoint[]; range: RangeOption }) {
  const [size, setSize] = useState({ width: 0, height: 300 });
  const width = size.width;
  const maxValue = Math.max(0, ...data.map((d) => Math.max(d.current, d.previous)));
  const { max, ticks } = niceTicks(maxValue);
  const compact = max >= 10_000;
  const last = data.length - 1;
  const showEndLabels = width >= 560 && data.length > 1;

  // Direct end labels only when the two line ends sit far enough apart; otherwise the legend carries identity.
  const plotHeight = size.height - MARGIN.top - MARGIN.bottom - X_AXIS_HEIGHT;
  const endGap = last >= 0 ? (Math.abs(data[last].current - data[last].previous) / max) * plotHeight : 0;
  const labelBoth = showEndLabels && endGap >= 16;

  const endLabel = (text: string, show: boolean) =>
    function EndLabel(props: { index?: number; x?: number | string; y?: number | string }) {
      if (!show || props.index !== last) return <g />;
      return (
        <text x={Number(props.x) + 10} y={Number(props.y)} dy={4} fontSize={12} fill="var(--ink-2)" fontWeight={500}>
          {text}
        </text>
      );
    };

  return (
    <div className="h-[280px] w-full sm:h-[320px] xl:h-[352px]">
      <ResponsiveContainer width="100%" height="100%" onResize={(w, h) => setSize({ width: w, height: h })}>
        <AreaChart
          data={data}
          margin={{ ...MARGIN, right: showEndLabels ? 92 : MARGIN.right }}
          accessibilityLayer
          title={`Revenue, ${range.phrase}, against the ${range.previousPhrase}`}
        >
          <CartesianGrid vertical={false} stroke={CHART.grid} />
          <XAxis
            dataKey="tick"
            height={X_AXIS_HEIGHT}
            tick={axisTick}
            tickLine={false}
            axisLine={{ stroke: CHART.axis }}
            minTickGap={28}
            interval="preserveStartEnd"
            tickMargin={8}
          />
          <YAxis
            domain={[0, max]}
            ticks={ticks}
            tick={axisTick}
            tickLine={false}
            axisLine={false}
            width={compact ? 52 : 60}
            tickFormatter={(v: number) => axisMoney(v, compact)}
            className="tabular-nums"
          />
          <Tooltip
            cursor={{ stroke: CHART.axis, strokeWidth: 1 }}
            content={(props) => <RevenueTooltip active={props.active} payload={props.payload} />}
            isAnimationActive={false}
          />
          <Line
            type="linear"
            dataKey="previous"
            name="Previous period"
            stroke={CHART.prev}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            dot={false}
            activeDot={{ r: 4, fill: CHART.prev, stroke: CHART.surface, strokeWidth: 2 }}
            label={endLabel("Previous", labelBoth)}
            isAnimationActive={false}
          />
          <Area
            type="linear"
            dataKey="current"
            name="Revenue"
            stroke={CHART.series1}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={CHART.wash}
            fillOpacity={1}
            dot={endDot(last, CHART.series1)}
            activeDot={{ r: 5, fill: CHART.series1, stroke: CHART.surface, strokeWidth: 2 }}
            label={endLabel("This period", showEndLabels)}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RevenueTable({ data, range }: { data: RevenuePoint[]; range: RangeOption }) {
  return (
    <DataTable
      className="max-h-[352px] overflow-y-auto"
      caption={`Revenue, ${range.phrase}, compared with the ${range.previousPhrase}`}
      columns={[
        { label: "Period" },
        { label: "Revenue", align: "right" },
        { label: "Compared with" },
        { label: "Revenue then", align: "right" },
        { label: "Change", align: "right" },
      ]}
      rows={[...data].reverse().map((d) => [
        d.label,
        formatCurrency(d.current),
        d.previousLabel,
        formatCurrency(d.previous),
        formatChange(pctChange(d.current, d.previous)),
      ])}
    />
  );
}
