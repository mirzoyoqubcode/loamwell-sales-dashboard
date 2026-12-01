"use client";

import clsx from "clsx";
import { CircleCheck, CircleX, Clock, CreditCard, MapPin, Package, RotateCcw, Truck, X } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { useDataset } from "@/lib/app-state";
import { CATEGORY_LABEL, CHANNEL_LABEL, COUNTRY_NAME } from "@/lib/data/catalog";
import type { Order, TimelineEventType } from "@/lib/data/types";
import { formatCurrency, formatDateTime, formatNumber, formatWeekdayDate, formatTime } from "@/lib/format";
import { selectCustomerSummary } from "@/lib/selectors/customers";
import { SegmentTag, StatusChip } from "@/components/ui/Badges";
import { IconButton } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";

const EVENT_LABEL: Record<TimelineEventType, string> = {
  placed: "Order placed",
  paid: "Payment captured",
  shipped: "Shipped",
  delivered: "Delivered",
  refunded: "Refunded",
  cancelled: "Cancelled",
};

const EVENT_ICON: Record<TimelineEventType, typeof Clock> = {
  placed: Package,
  paid: CreditCard,
  shipped: Truck,
  delivered: CircleCheck,
  refunded: RotateCcw,
  cancelled: CircleX,
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line px-5 py-5 first:border-t-0 sm:px-6">
      <h3 className="mb-3 text-[13px] font-semibold text-ink">{title}</h3>
      {children}
    </section>
  );
}

function OrderDetail({ order, onClose }: { order: Order; onClose: () => void }) {
  const ds = useDataset();
  const customer = ds.customerById.get(order.customerId);
  const summary = useMemo(() => selectCustomerSummary(ds, order.customerId), [ds, order.customerId]);

  const done = new Set(order.timeline.map((e) => e.type));
  const pending: TimelineEventType[] =
    order.status === "paid" ? ["shipped", "delivered"] : order.status === "shipped" ? ["delivered"] : [];

  return (
    <>
      <div className="flex items-start gap-3 border-b border-line px-5 pb-4 pt-5 sm:px-6">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 id="order-drawer-title" className="font-display text-[22px] font-semibold tracking-[-0.01em] text-ink">
              {order.id}
            </h2>
            <StatusChip status={order.status} />
          </div>
          <p className="mt-1 text-[13px] text-muted">
            Placed {formatWeekdayDate(order.placedAt)} at {formatTime(order.placedAt)} UTC, via {CHANNEL_LABEL[order.channel].toLowerCase()}
          </p>
        </div>
        <IconButton label="Close order details" onClick={onClose} className="-mr-2 -mt-1">
          <X aria-hidden className="size-5" />
        </IconButton>
      </div>

      <div className="flex-1 overflow-y-auto">
        <Section title="Customer">
          {customer ? (
            <div className="rounded-xl border border-line p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{customer.name}</p>
                  <p className="truncate text-[13px] text-muted">{customer.email}</p>
                </div>
                {summary && <SegmentTag segment={summary.segment} />}
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-[13px] text-ink-2">
                <MapPin aria-hidden className="size-3.5 text-muted" />
                {customer.city}, {COUNTRY_NAME[customer.country]}
              </p>
              {summary && (
                <p className="mt-1 text-[13px] text-ink-2">
                  {formatNumber(summary.orders)} {summary.orders === 1 ? "order" : "orders"}, {formatCurrency(summary.lifetimeValue)} lifetime value
                </p>
              )}
              <Link
                href={`/customers?q=${encodeURIComponent(customer.name)}`}
                className="mt-3 inline-block rounded-md text-[13px] font-medium text-accent-text hover:underline"
              >
                Open in customers
              </Link>
            </div>
          ) : (
            <p className="text-sm text-muted">Customer record not found.</p>
          )}
        </Section>

        <Section title={`Items (${order.itemCount})`}>
          <ul className="divide-y divide-line">
            {order.items.map((it) => {
              const p = ds.productById.get(it.productId);
              return (
                <li key={it.productId} className="flex items-start gap-3 py-2.5 first:pt-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-ink">{p?.name ?? it.productId}</p>
                    <p className="text-xs text-muted">
                      {p ? `${p.sku}, ${CATEGORY_LABEL[p.category]}` : ""}
                    </p>
                  </div>
                  <p className="whitespace-nowrap text-right text-[13px] tabular-nums text-ink-2">
                    {it.quantity} x {formatCurrency(it.unitPrice, true)}
                  </p>
                  <p className="w-20 whitespace-nowrap text-right text-[13px] font-semibold tabular-nums text-ink">
                    {formatCurrency(it.quantity * it.unitPrice, true)}
                  </p>
                </li>
              );
            })}
          </ul>
          <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-[13px]">
            <div className="flex justify-between">
              <dt className="text-ink-2">Subtotal</dt>
              <dd className="tabular-nums text-ink">{formatCurrency(order.subtotal, true)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between">
                <dt className="text-ink-2">Discount</dt>
                <dd className="tabular-nums text-ink">{"−"}{formatCurrency(order.discount, true)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-ink-2">Shipping</dt>
              <dd className="tabular-nums text-ink">{order.shipping === 0 ? "Free" : formatCurrency(order.shipping, true)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-2 text-sm">
              <dt className="font-semibold text-ink">Total</dt>
              <dd className="font-semibold tabular-nums text-ink">{formatCurrency(order.total, true)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted">
            Paid with {order.paymentMethod}. Ships to {COUNTRY_NAME[order.country]}.
          </p>
        </Section>

        <Section title="Timeline">
          <ol className="relative">
            {order.timeline.map((e, i) => {
              const Icon = EVENT_ICON[e.type];
              const last = i === order.timeline.length - 1 && pending.length === 0;
              const tone =
                e.type === "refunded" ? "text-serious-text" : e.type === "cancelled" ? "text-bad-text" : e.type === "delivered" ? "text-good-text" : "text-ink-2";
              return (
                <li key={e.type} className="relative flex gap-3 pb-5 last:pb-0">
                  {!last && <div aria-hidden className="absolute bottom-0 left-[13px] top-7 w-px bg-line-strong" />}
                  <div className="relative z-[1] flex size-7 shrink-0 items-center justify-center rounded-full border border-line bg-surface">
                    <Icon aria-hidden className={clsx("size-3.5", tone)} strokeWidth={2.25} />
                  </div>
                  <div className="min-w-0 pt-0.5">
                    <p className="text-[13px] font-medium text-ink">{EVENT_LABEL[e.type]}</p>
                    <p className="text-xs tabular-nums text-muted">{formatDateTime(e.at)} UTC</p>
                    {e.note && <p className="mt-0.5 text-xs text-ink-2">{e.note}</p>}
                  </div>
                </li>
              );
            })}
            {pending
              .filter((t) => !done.has(t))
              .map((t, i, arr) => {
                const Icon = EVENT_ICON[t];
                return (
                  <li key={t} className="relative flex gap-3 pb-5 last:pb-0">
                    {i < arr.length - 1 && <div aria-hidden className="absolute bottom-0 left-[13px] top-7 w-px border-l border-dashed border-line-strong" />}
                    <div className="relative z-[1] flex size-7 shrink-0 items-center justify-center rounded-full border border-dashed border-line-strong bg-surface">
                      <Icon aria-hidden className="size-3.5 text-muted" />
                    </div>
                    <div className="pt-0.5">
                      <p className="text-[13px] font-medium text-muted">{EVENT_LABEL[t]}</p>
                      <p className="text-xs text-muted">Not yet</p>
                    </div>
                  </li>
                );
              })}
          </ol>
        </Section>
      </div>
    </>
  );
}

export function OrderDrawer({ order, open, onClose }: { order: Order | null; open: boolean; onClose: () => void }) {
  return (
    <Drawer open={open} onClose={onClose} labelledBy="order-drawer-title">
      {order && <OrderDetail order={order} onClose={onClose} />}
    </Drawer>
  );
}
