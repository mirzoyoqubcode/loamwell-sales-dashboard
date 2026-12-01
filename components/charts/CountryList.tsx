import type { CountrySales } from "@/lib/selectors/overview";
import { formatCurrencyCompact, formatPercent } from "@/lib/format";

/**
 * Meter list: one row per country with a name, an aligned bar and the figures. Every value is printed,
 * so the list doubles as its own table. The folded "Other" row uses the de-emphasis gray.
 */
export function CountryList({ data }: { data: CountrySales[] }) {
  if (data.length === 0) return <p className="text-sm text-muted">No orders in this period.</p>;
  const max = Math.max(...data.map((d) => d.sales), 1);
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.code} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 text-[13px] sm:grid-cols-[8.5rem_minmax(0,1fr)_auto]">
          <p className="truncate text-ink">{d.label}</p>
          <div aria-hidden className="col-span-2 row-start-2 h-2 rounded-full bg-track sm:col-span-1 sm:row-start-auto">
            <div
              className={d.code === "other" ? "h-full rounded-full bg-series-prev" : "h-full rounded-full bg-series-1"}
              style={{ width: `${Math.max(2, (d.sales / max) * 100)}%` }}
            />
          </div>
          <p className="col-start-2 row-start-1 whitespace-nowrap text-right tabular-nums sm:col-start-auto sm:row-start-auto">
            <span className="font-semibold text-ink">{formatCurrencyCompact(d.sales)}</span>{" "}
            <span className="inline-block w-12 text-muted">{formatPercent(d.share, 0)}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}
