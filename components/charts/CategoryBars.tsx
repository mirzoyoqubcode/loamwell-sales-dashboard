"use client";

import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { CategorySales } from "@/lib/selectors/overview";
import type { RangeOption } from "@/lib/selectors/range";
import { formatChange, formatCurrency, formatCurrencyCompact, formatNumber, formatPercent } from "@/lib/format";
import { CHART, DataTable, TooltipCard, TooltipRow, axisTick } from "./ChartParts";

interface TooltipArgs {
  active?: boolean;
  payload?: readonly { payload?: CategorySales }[];
}

function CategoryTooltip({ active, payload, range }: TooltipArgs & { range: RangeOption }) {
  const c = payload?.[0]?.payload;
  if (!active || !c) return null;
  return (
    <TooltipCard title={c.label}>
      <TooltipRow color={CHART.series1} value={formatCurrency(c.sales)} label="sales" />
      <TooltipRow keyShape="none" value={formatPercent(c.share)} label="of item sales" />
      <TooltipRow keyShape="none" value={formatNumber(c.units)} label="units sold" />
      <p className="pt-1 text-xs text-muted">
        {formatChange(c.change)} vs the {range.previousPhrase}
      </p>
    </TooltipCard>
  );
}

/** Ranked horizontal bars, one hue: the categories are nominal, so length carries the comparison. */
export function CategoryBars({ data, range }: { data: CategorySales[]; range: RangeOption }) {
  const height = data.length * 50 + 8;
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 64, bottom: 4, left: 0 }} barCategoryGap={12} accessibilityLayer>
          <XAxis type="number" hide domain={[0, "dataMax"]} />
          <YAxis
            type="category"
            dataKey="label"
            width={118}
            tick={{ ...axisTick, fill: "var(--ink-2)", fontSize: 13 }}
            tickLine={false}
            axisLine={{ stroke: CHART.axis }}
          />
          <Tooltip
            cursor={{ fill: "var(--surface-2)" }}
            content={(props) => <CategoryTooltip active={props.active} payload={props.payload} range={range} />}
            isAnimationActive={false}
          />
          <Bar
            dataKey="sales"
            name="Sales"
            fill={CHART.series1}
            barSize={20}
            radius={[0, 4, 4, 0]}
            activeBar={{ fillOpacity: 0.82 }}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="sales"
              position="right"
              offset={8}
              formatter={(v: unknown) => formatCurrencyCompact(Number(v))}
              style={{ fill: "var(--ink)", fontSize: 12, fontWeight: 600 }}
              className="tabular-nums"
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryTable({ data, range }: { data: CategorySales[]; range: RangeOption }) {
  return (
    <DataTable
      caption={`Item sales by category, ${range.phrase}`}
      columns={[
        { label: "Category" },
        { label: "Sales", align: "right" },
        { label: "Share", align: "right" },
        { label: "Units", align: "right" },
        { label: "Change", align: "right" },
      ]}
      rows={data.map((c) => [
        c.label,
        formatCurrency(c.sales),
        formatPercent(c.share),
        formatNumber(c.units),
        formatChange(c.change),
      ])}
    />
  );
}
