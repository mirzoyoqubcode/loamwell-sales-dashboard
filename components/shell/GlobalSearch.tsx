"use client";

import clsx from "clsx";
import { Package, Search, ShoppingBag, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useDataset } from "@/lib/app-state";
import { STATUS_LABEL } from "@/lib/data/catalog";
import { formatCurrency, formatDateShort } from "@/lib/format";

interface Result {
  id: string;
  kind: "order" | "customer" | "product";
  title: string;
  meta: string;
  href: string;
}

const GROUP_LABEL: Record<Result["kind"], string> = {
  order: "Orders",
  customer: "Customers",
  product: "Products",
};

const ICONS = { order: ShoppingBag, customer: User, product: Package };

/** Top bar search across orders, customers and products. A combobox with a grouped listbox. */
export function GlobalSearch() {
  const ds = useDataset();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const results = useMemo<Result[]>(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const out: Result[] = [];
    const orderHits = ds.orders.filter((o) => o.id.toLowerCase().includes(q)).slice(-4).reverse();
    for (const o of orderHits) {
      const c = ds.customerById.get(o.customerId);
      out.push({
        id: `o-${o.id}`,
        kind: "order",
        title: o.id,
        meta: `${c?.name ?? "Customer"}, ${formatCurrency(o.total, true)}, ${STATUS_LABEL[o.status]}, ${formatDateShort(o.placedAt)}`,
        href: `/orders?order=${encodeURIComponent(o.id)}`,
      });
    }
    const customerHits = ds.customers
      .filter((c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q))
      .slice(0, 4);
    for (const c of customerHits) {
      out.push({
        id: `c-${c.id}`,
        kind: "customer",
        title: c.name,
        meta: c.email,
        href: `/customers?q=${encodeURIComponent(c.name)}`,
      });
    }
    const productHits = ds.products
      .filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
      .slice(0, 4);
    for (const p of productHits) {
      out.push({
        id: `p-${p.id}`,
        kind: "product",
        title: p.name,
        meta: `${p.sku}, ${formatCurrency(p.price)}`,
        href: `/products?q=${encodeURIComponent(p.name)}`,
      });
    }
    return out;
  }, [ds, query]);

  const showList = open && query.trim().length >= 2;
  const activeIndex = Math.min(active, Math.max(0, results.length - 1));

  // "/" focuses search from anywhere outside a text field.
  useEffect(() => {
    function onKey(e: globalThis.KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return;
      e.preventDefault();
      inputRef.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function go(r: Result) {
    setOpen(false);
    setQuery("");
    (document.activeElement as HTMLElement | null)?.blur();
    router.push(r.href);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (results.length ? (Math.min(a, results.length - 1) + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (results.length ? (Math.min(a, results.length - 1) - 1 + results.length) % results.length : 0));
    } else if (e.key === "Enter") {
      const r = results[activeIndex];
      if (showList && r) {
        e.preventDefault();
        go(r);
      }
    } else if (e.key === "Escape") {
      if (query) setQuery("");
      else inputRef.current?.blur();
      setOpen(false);
    }
  }

  const groups = (["order", "customer", "product"] as const)
    .map((kind) => ({ kind, items: results.filter((r) => r.kind === kind) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="relative w-full max-w-[440px]">
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label="Search orders, customers and products"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && results[activeIndex] ? `${listId}-${results[activeIndex].id}` : undefined}
        placeholder=" "
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKeyDown}
        className="peer h-10 w-full rounded-xl border border-line bg-surface pl-9 pr-10 text-sm text-ink transition-colors hover:border-line-strong focus-visible:border-focus focus-visible:outline-2 focus-visible:outline-offset-0"
      />
      {/* Placeholder that can change with the breakpoint; hidden as soon as there is text. */}
      <span
        aria-hidden
        className="pointer-events-none absolute left-9 top-1/2 -translate-y-1/2 truncate text-sm text-muted peer-[:not(:placeholder-shown)]:hidden"
      >
        <span className="sm:hidden">Search</span>
        <span className="hidden sm:inline">Search orders, customers, products</span>
      </span>
      {!query && (
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden h-6 -translate-y-1/2 items-center rounded-md border border-line bg-surface-2 px-1.5 font-sans text-xs text-muted md:inline-flex">
          /
        </kbd>
      )}

      {showList && (
        <div
          id={listId}
          role="listbox"
          aria-label="Search results"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 max-h-[min(420px,70vh)] overflow-y-auto rounded-xl border border-line bg-surface p-1.5 shadow-pop"
        >
          {groups.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted">
              Nothing matches &ldquo;{query.trim()}&rdquo;. Try an order number like LW-12950, a name or a product.
            </p>
          ) : (
            groups.map((g) => (
              <div key={g.kind} role="group" aria-labelledby={`${listId}-${g.kind}`} className="py-1">
                <div id={`${listId}-${g.kind}`} className="px-2.5 pb-1 pt-1.5 text-xs font-semibold text-muted">
                  {GROUP_LABEL[g.kind]}
                </div>
                {g.items.map((r) => {
                  const index = results.indexOf(r);
                  const Icon = ICONS[r.kind];
                  return (
                    <div
                      key={r.id}
                      id={`${listId}-${r.id}`}
                      role="option"
                      aria-selected={index === activeIndex}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => go(r)}
                      onMouseEnter={() => setActive(index)}
                      className={clsx(
                        "flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2",
                        index === activeIndex ? "bg-surface-2" : "",
                      )}
                    >
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-ink-2">
                        <Icon aria-hidden className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-ink">{r.title}</div>
                        <div className="truncate text-xs text-muted">{r.meta}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
