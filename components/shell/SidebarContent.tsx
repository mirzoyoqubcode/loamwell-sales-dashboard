"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Info, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { useMemo } from "react";
import { useDataset } from "@/lib/app-state";
import { selectProductSummaries } from "@/lib/selectors/products";
import { IconButton } from "@/components/ui/Button";
import { BrandMark } from "./BrandMark";
import { NAV_MAIN, NAV_SECONDARY, isActive, type NavItem } from "./nav";

export const DEMO_NOTE = "Demo project by Mirzoyoqub R. Fake data.";

function useBadges() {
  const ds = useDataset();
  return useMemo(() => {
    const toShip = ds.orders.filter((o) => o.status === "paid").length;
    const lowStock = selectProductSummaries(ds).filter((p) => p.stockStatus !== "ok").length;
    return { toShip, lowStock };
  }, [ds]);
}

function NavLink({
  item,
  collapsed,
  badge,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  badge?: { count: number; label: string; tone: "accent" | "warning" };
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const active = isActive(pathname, item.href);
  const Icon = item.icon;
  const label = badge && badge.count > 0 ? `${item.label}, ${badge.count} ${badge.label}` : item.label;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? label : undefined}
      title={collapsed ? label : undefined}
      className={clsx(
        "group relative flex h-10 items-center gap-3 rounded-lg text-sm font-medium transition-colors focus-visible:outline-celadon",
        collapsed ? "justify-center px-0" : "px-3",
        active ? "bg-sidebar-active text-sidebar-ink" : "text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-ink",
      )}
    >
      {active && <span aria-hidden className="absolute -left-3 top-2 bottom-2 w-[3px] rounded-r-full bg-celadon" />}
      <span className="relative inline-flex">
        <Icon aria-hidden className="size-[18px]" strokeWidth={active ? 2.25 : 2} />
        {collapsed && badge && badge.count > 0 && (
          <span
            aria-hidden
            className={clsx(
              "absolute -right-1.5 -top-1 size-2 rounded-full ring-2 ring-sidebar",
              badge.tone === "warning" ? "bg-warning" : "bg-celadon",
            )}
          />
        )}
      </span>
      {!collapsed && (
        <>
          <span className="flex-1 truncate">{item.label}</span>
          {badge && badge.count > 0 && (
            <span
              className={clsx(
                "rounded-full px-2 text-[11px] font-semibold tabular-nums leading-5",
                badge.tone === "warning" ? "bg-warning/90 text-[#2a1d00]" : "bg-celadon/20 text-celadon",
              )}
            >
              <span aria-hidden>{badge.count}</span>
              <span className="sr-only">
                {badge.count} {badge.label}
              </span>
            </span>
          )}
        </>
      )}
    </Link>
  );
}

export function SidebarContent({
  collapsed = false,
  onToggleCollapse,
  onClose,
  onNavigate,
  titleId,
}: {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onClose?: () => void;
  onNavigate?: () => void;
  titleId?: string;
}) {
  const badges = useBadges();
  const badgeFor = (item: NavItem) =>
    item.badge === "toShip"
      ? { count: badges.toShip, label: "to ship", tone: "accent" as const }
      : item.badge === "lowStock"
        ? { count: badges.lowStock, label: "low on stock", tone: "warning" as const }
        : undefined;

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-ink [--focus:var(--celadon)]">
      <div className={clsx("flex h-16 shrink-0 items-center gap-3", collapsed ? "justify-center px-2" : "px-5")}>
        <Link
          href="/overview"
          onClick={onNavigate}
          className={clsx("flex min-w-0 items-center gap-2.5 rounded-lg", collapsed && "sr-only")}
        >
          <BrandMark className="size-8" />
          <span className="min-w-0">
            <span id={titleId} className="block truncate font-display text-[17px] font-semibold leading-5 tracking-[-0.01em]">
              Loamwell
            </span>
            <span className="block text-xs text-sidebar-muted">Store admin</span>
          </span>
        </Link>
        {collapsed && (
          <Link href="/overview" onClick={onNavigate} className="rounded-lg" aria-label="Loamwell, go to overview">
            <BrandMark className="size-8" />
          </Link>
        )}
        {onClose && (
          <IconButton tone="sidebar" label="Close menu" onClick={onClose} className="ml-auto">
            <X aria-hidden className="size-5" />
          </IconButton>
        )}
      </div>

      <nav aria-label="Main" className={clsx("flex flex-1 flex-col overflow-y-auto pb-4 pt-3", collapsed ? "px-3" : "px-3")}>
        <ul className="flex flex-col gap-1">
          {NAV_MAIN.map((item) => (
            <li key={item.href}>
              <NavLink item={item} collapsed={collapsed} badge={badgeFor(item)} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
        <div className="my-4 h-px bg-sidebar-line" />
        <ul className="flex flex-col gap-1">
          {NAV_SECONDARY.map((item) => (
            <li key={item.href}>
              <NavLink item={item} collapsed={collapsed} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-6">
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={clsx(
                "mb-3 flex h-9 w-full items-center gap-3 rounded-lg text-[13px] text-sidebar-muted transition-colors hover:bg-sidebar-hover hover:text-sidebar-ink",
                collapsed ? "justify-center" : "px-3",
              )}
            >
              {collapsed ? (
                <PanelLeftOpen aria-hidden className="size-[18px]" />
              ) : (
                <PanelLeftClose aria-hidden className="size-[18px]" />
              )}
              {!collapsed && <span>Collapse</span>}
            </button>
          )}
          {collapsed ? (
            <div className="flex justify-center" title={DEMO_NOTE}>
              <Info aria-hidden className="size-4 text-sidebar-muted" />
              <p className="sr-only">{DEMO_NOTE}</p>
            </div>
          ) : (
            <div className="rounded-xl border border-sidebar-line bg-white/[0.03] px-3.5 py-3">
              <p className="text-xs font-semibold text-sidebar-ink">Portfolio demo</p>
              <p className="mt-0.5 text-xs leading-[18px] text-sidebar-muted">{DEMO_NOTE}</p>
            </div>
          )}
        </div>
      </nav>
    </div>
  );
}
