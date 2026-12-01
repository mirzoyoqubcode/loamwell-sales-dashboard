import clsx from "clsx";
import { CircleCheck, CircleX, Clock, Crown, Repeat, RotateCcw, TriangleAlert, Truck, UserPlus, PackageX } from "lucide-react";
import { STATUS_LABEL } from "@/lib/data/catalog";
import type { OrderStatus } from "@/lib/data/types";
import { SEGMENT_LABEL, type Segment } from "@/lib/selectors/customers";
import type { StockStatus } from "@/lib/selectors/products";

/*
 * Status chips always pair an icon and a label with the color, so state never relies on color alone.
 * Text stays in ink tokens; the color sits on the icon and a faint wash.
 */
const STATUS_STYLE: Record<OrderStatus, { icon: typeof Clock; chip: string; icon_: string }> = {
  paid: { icon: Clock, chip: "bg-surface-3", icon_: "text-ink-2" },
  shipped: { icon: Truck, chip: "bg-surface-3", icon_: "text-ink-2" },
  delivered: {
    icon: CircleCheck,
    chip: "bg-[color-mix(in_srgb,var(--good)_13%,transparent)]",
    icon_: "text-good-text",
  },
  refunded: {
    icon: RotateCcw,
    chip: "bg-[color-mix(in_srgb,var(--serious)_16%,transparent)]",
    icon_: "text-serious-text",
  },
  cancelled: {
    icon: CircleX,
    chip: "bg-[color-mix(in_srgb,var(--critical)_12%,transparent)]",
    icon_: "text-bad-text",
  },
};

export function StatusChip({ status, className }: { status: OrderStatus; className?: string }) {
  const s = STATUS_STYLE[status];
  const Icon = s.icon;
  return (
    <span
      className={clsx(
        "inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full pl-1.5 pr-2.5 text-xs font-medium text-ink",
        s.chip,
        className,
      )}
    >
      <Icon aria-hidden className={clsx("size-3.5", s.icon_)} strokeWidth={2.25} />
      {STATUS_LABEL[status]}
    </span>
  );
}

const SEGMENT_STYLE: Record<Segment, { icon: typeof Crown; chip: string; icon_: string }> = {
  vip: { icon: Crown, chip: "bg-accent-soft ring-1 ring-inset ring-[color-mix(in_srgb,var(--accent)_30%,transparent)]", icon_: "text-accent-text" },
  returning: { icon: Repeat, chip: "bg-surface-3", icon_: "text-ink-2" },
  new: { icon: UserPlus, chip: "bg-surface-3", icon_: "text-ink-2" },
};

export function SegmentTag({ segment, className }: { segment: Segment; className?: string }) {
  const s = SEGMENT_STYLE[segment];
  const Icon = s.icon;
  return (
    <span
      className={clsx(
        "inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full pl-1.5 pr-2.5 text-xs font-medium text-ink",
        s.chip,
        className,
      )}
    >
      <Icon aria-hidden className={clsx("size-3.5", s.icon_)} strokeWidth={2.25} />
      {SEGMENT_LABEL[segment]}
    </span>
  );
}

export function StockBadge({ status, stock }: { status: StockStatus; stock: number }) {
  if (status === "ok") {
    return (
      <span className="inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full bg-surface-3 px-2.5 text-xs font-medium text-ink">
        In stock
      </span>
    );
  }
  const out = status === "out";
  const Icon = out ? PackageX : TriangleAlert;
  return (
    <span
      className={clsx(
        "inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full pl-1.5 pr-2.5 text-xs font-medium text-ink",
        out
          ? "bg-[color-mix(in_srgb,var(--critical)_13%,transparent)]"
          : "bg-[color-mix(in_srgb,var(--warning)_22%,transparent)]",
      )}
    >
      <Icon aria-hidden className={clsx("size-3.5", out ? "text-bad-text" : "text-warning-text")} strokeWidth={2.25} />
      {out ? "Out of stock" : `Low stock: ${stock} left`}
    </span>
  );
}
