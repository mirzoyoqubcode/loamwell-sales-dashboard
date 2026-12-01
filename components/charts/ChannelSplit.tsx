"use client";

import { useCallback, useState } from "react";
import { CHANNEL_LABEL } from "@/lib/data/catalog";
import type { Channel } from "@/lib/data/types";
import type { ChannelSales } from "@/lib/selectors/overview";
import type { RangeOption } from "@/lib/selectors/range";
import { formatCurrency, formatCurrencyCompact, formatNumber, formatPercent } from "@/lib/format";
import { CHART, DataTable, LegendKey, TooltipCard, TooltipRow } from "./ChartParts";

/** Color follows the channel, never its rank, so it stays put when the range changes. */
export const CHANNEL_COLOR: Record<Channel, string> = {
  web: CHART.series1,
  mobile: CHART.series2,
  marketplace: CHART.series3,
};

const CHANNEL_INK: Record<Channel, string> = {
  web: "var(--on-series-1)",
  mobile: "var(--on-series-2)",
  marketplace: "var(--on-series-3)",
};

/** Roughly how wide a block must be to print its share inside with padding. */
const MIN_LABEL_PX = 46;

/**
 * Tall segmented bar: one whole (sales) split into channels. Each block prints its share where it fits;
 * hover or keyboard focus shows the full figures, and the legend below lists names and amounts.
 */
export function ChannelSplit({ data, range }: { data: ChannelSales[]; range: RangeOption }) {
  const [active, setActive] = useState<Channel | null>(null);
  const [width, setWidth] = useState(0);
  const measure = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const total = data.reduce((s, d) => s + d.sales, 0);
  const visible = data.filter((d) => d.sales > 0);
  const activeRow = data.find((d) => d.channel === active);

  return (
    <div>
      <div
        className="relative"
        onPointerLeave={() => setActive(null)}
        ref={measure}
      >
        <div
          role="group"
          aria-label={`Sales by channel, ${range.phrase}`}
          className="flex h-7 w-full gap-[2px]"
        >
          {visible.map((d) => {
            const px = d.share * (width - 2 * (visible.length - 1));
            const label = `${CHANNEL_LABEL[d.channel]}: ${formatCurrency(d.sales)}, ${formatPercent(d.share)} of sales, ${formatNumber(d.orders)} orders`;
            return (
              <div
                key={d.channel}
                role="img"
                tabIndex={0}
                aria-label={label}
                onPointerEnter={() => setActive(d.channel)}
                onFocus={() => setActive(d.channel)}
                onBlur={() => setActive(null)}
                style={{ flexGrow: d.share, flexBasis: 0, background: CHANNEL_COLOR[d.channel] }}
                className="flex min-w-[3px] items-center overflow-visible rounded-[4px] px-2 outline-offset-2 transition-[filter] hover:brightness-110 focus-visible:brightness-110"
              >
                {px >= MIN_LABEL_PX && (
                  <span aria-hidden className="text-xs font-semibold tabular-nums" style={{ color: CHANNEL_INK[d.channel] }}>
                    {Math.round(d.share * 100)}%
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {activeRow && (
          <div className="pointer-events-none absolute left-0 top-[calc(100%+8px)] z-10">
            <TooltipCard title={CHANNEL_LABEL[activeRow.channel]}>
              <TooltipRow color={CHANNEL_COLOR[activeRow.channel]} value={formatCurrency(activeRow.sales)} label="sales" />
              <TooltipRow keyShape="none" value={formatPercent(activeRow.share)} label="of all sales" />
              <TooltipRow keyShape="none" value={formatNumber(activeRow.orders)} label="orders" />
              <TooltipRow keyShape="none" value={formatCurrency(activeRow.aov, true)} label="average order" />
            </TooltipCard>
          </div>
        )}
      </div>

      {total === 0 ? (
        <p className="mt-4 text-sm text-muted">No sales in this period.</p>
      ) : (
        <ul className="mt-5 divide-y divide-line">
          {data.map((d) => (
            <li key={d.channel} className="flex items-center gap-3 py-2.5 text-[13px]">
              <LegendKey color={CHANNEL_COLOR[d.channel]} shape="rect" />
              <span className="flex-1 font-medium text-ink">{CHANNEL_LABEL[d.channel]}</span>
              <span className="tabular-nums text-muted">{formatNumber(d.orders)} orders</span>
              <span className="w-16 text-right font-semibold tabular-nums text-ink">{formatCurrencyCompact(d.sales)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ChannelTable({ data, range }: { data: ChannelSales[]; range: RangeOption }) {
  return (
    <DataTable
      caption={`Sales by channel, ${range.phrase}`}
      columns={[
        { label: "Channel" },
        { label: "Sales", align: "right" },
        { label: "Share", align: "right" },
        { label: "Orders", align: "right" },
        { label: "Avg. order", align: "right" },
      ]}
      rows={data.map((d) => [
        CHANNEL_LABEL[d.channel],
        formatCurrency(d.sales),
        formatPercent(d.share),
        formatNumber(d.orders),
        formatCurrency(d.aov, true),
      ])}
    />
  );
}
