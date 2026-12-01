"use client";

import { Eye, EyeOff, LogIn } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { getDataset } from "@/lib/data/dataset";
import { formatCurrencyCompact, formatDate, formatNumber } from "@/lib/format";
import { STORAGE_KEYS, writeStorage } from "@/lib/storage";
import { BrandMark } from "@/components/shell/BrandMark";
import { DEMO_NOTE } from "@/components/shell/SidebarContent";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/Fields";

const DEMO_EMAIL = "demo@loamwell.example";
const DEMO_PASSWORD = "loamwell-demo-2026";

function useStoreFacts() {
  return useMemo(() => {
    const ds = getDataset();
    const lastYear = ds.orders.filter((o) => o.day >= ds.days - 365 && o.status !== "cancelled");
    return {
      orders: lastYear.length,
      revenue: lastYear.reduce((s, o) => s + o.total, 0),
      customers: ds.customers.length,
      products: ds.products.length,
      through: formatDate(ds.lastDay),
    };
  }, []);
}

export function LoginView() {
  const router = useRouter();
  const facts = useStoreFacts();
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Fill in both fields, or reload the page to restore the demo values.");
      return;
    }
    setBusy(true);
    writeStorage(STORAGE_KEYS.auth, "1");
    router.push("/overview");
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <div className="relative flex flex-col overflow-hidden bg-sidebar px-6 py-6 text-sidebar-ink sm:px-10 lg:py-10">
        <div className="flex items-center gap-2.5">
          <BrandMark className="size-9" />
          <div>
            <div className="font-display text-lg font-semibold leading-5 tracking-[-0.01em]">Loamwell</div>
            <div className="text-xs text-sidebar-muted">Store admin</div>
          </div>
        </div>

        <div className="mt-10 max-w-[30rem] lg:my-auto lg:py-12">
          <p className="font-display text-[clamp(28px,4vw,44px)] font-semibold leading-[1.05] tracking-[-0.025em] [font-variation-settings:'opsz'_96]">
            Sales, orders and stock for a small home goods shop, in one place.
          </p>
          <p className="mt-4 max-w-[34rem] text-[15px] leading-6 text-sidebar-muted">
            Loamwell is a made-up online store selling stoneware, linen, lighting and garden goods.
            Everything you see is generated in your browser from a fixed seed.
          </p>

          <dl className="mt-8 hidden grid-cols-2 gap-px overflow-hidden rounded-2xl border border-sidebar-line bg-sidebar-line sm:grid">
            {[
              { k: "Revenue, last 12 months", v: formatCurrencyCompact(facts.revenue) },
              { k: "Orders, last 12 months", v: formatNumber(facts.orders) },
              { k: "Customers", v: formatNumber(facts.customers) },
              { k: "Products", v: formatNumber(facts.products) },
            ].map((f) => (
              <div key={f.k} className="bg-sidebar px-5 py-4">
                <dt className="text-xs text-sidebar-muted">{f.k}</dt>
                <dd className="mt-1 text-2xl font-semibold tracking-[-0.01em] text-sidebar-ink">{f.v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 hidden text-xs text-sidebar-muted sm:block">Data runs through {facts.through}.</p>
        </div>
      </div>

      <main className="flex items-center justify-center bg-page px-4 py-10 sm:px-10">
        <div className="w-full max-w-[400px]">
          <h1 className="font-display text-[28px] font-semibold leading-tight tracking-[-0.02em] [font-variation-settings:'opsz'_48]">
            Sign in to the demo
          </h1>
          <p className="mt-1.5 text-sm text-ink-2">The fields are already filled in. No real account is needed.</p>

          <form onSubmit={onSubmit} noValidate className="mt-8 rounded-2xl border border-line bg-surface p-6">
            <div className="space-y-4">
              <div>
                <label htmlFor="email" className="text-[13px] font-medium text-ink">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="off"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                  className={`${inputClass} mt-1.5 h-10`}
                />
              </div>
              <div>
                <label htmlFor="password" className="text-[13px] font-medium text-ink">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="off"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError("");
                    }}
                    className={`${inputClass} h-10 pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute right-1 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-ink"
                  >
                    {showPassword ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
                  </button>
                </div>
              </div>
            </div>

            {error && (
              <p role="alert" className="mt-4 text-[13px] text-bad-text">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" size="lg" className="mt-6 w-full" disabled={busy} icon={<LogIn aria-hidden className="size-4" />}>
              {busy ? "Opening the demo" : "Enter demo"}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-muted">{DEMO_NOTE}</p>
        </div>
      </main>
    </div>
  );
}
