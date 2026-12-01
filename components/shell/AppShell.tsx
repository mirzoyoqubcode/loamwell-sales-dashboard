"use client";

import clsx from "clsx";
import { Menu, Moon, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { DashboardProvider } from "@/lib/app-state";
import { NOT_HYDRATED, STORAGE_KEYS, useStoredValue } from "@/lib/storage";
import { useTheme } from "@/lib/theme";
import { IconButton } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";
import { ToastProvider } from "@/components/ui/Toast";
import { GlobalSearch } from "./GlobalSearch";
import { ShellSkeleton } from "./ShellSkeleton";
import { SidebarContent } from "./SidebarContent";
import { UserMenu } from "./UserMenu";

function ThemeToggle() {
  const { resolved, setPreference } = useTheme();
  const next = resolved === "dark" ? "light" : "dark";
  return (
    <div className="hidden sm:block">
      <IconButton label={`Switch to ${next} theme`} onClick={() => setPreference(next)}>
        {resolved === "dark" ? <Sun aria-hidden className="size-[18px]" /> : <Moon aria-hidden className="size-[18px]" />}
      </IconButton>
    </div>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const [collapsedRaw, setCollapsedRaw] = useStoredValue(STORAGE_KEYS.sidebar);
  const collapsed = collapsedRaw === "1";
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-3"
      >
        Skip to content
      </a>

      <aside
        className={clsx(
          "fixed inset-y-0 left-0 z-30 hidden overflow-hidden transition-[width] duration-200 lg:block",
          collapsed ? "w-[76px]" : "w-[248px]",
        )}
      >
        <SidebarContent collapsed={collapsed} onToggleCollapse={() => setCollapsedRaw(collapsed ? null : "1")} />
      </aside>

      <Drawer open={mobileOpen} onClose={closeMobile} side="left" labelledBy="mobile-nav-title">
        <SidebarContent onClose={closeMobile} onNavigate={closeMobile} titleId="mobile-nav-title" />
      </Drawer>

      <div
        className={clsx(
          "flex min-h-dvh min-w-0 flex-col transition-[padding] duration-200",
          collapsed ? "lg:pl-[76px]" : "lg:pl-[248px]",
        )}
      >
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-line bg-page/85 px-4 backdrop-blur-md sm:gap-3 sm:px-6 lg:px-8">
          <IconButton label="Open menu" className="-ml-1.5 lg:hidden" onClick={() => setMobileOpen(true)}>
            <Menu aria-hidden className="size-5" />
          </IconButton>
          <GlobalSearch />
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <UserMenu />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="flex-1 px-4 pb-14 pt-6 outline-none sm:px-6 lg:px-8 lg:pt-8">
          <div className="mx-auto w-full max-w-[1360px]">{children}</div>
        </main>
      </div>
    </div>
  );
}

/** Demo auth gate: the login screen sets a localStorage flag; without it, every app route sends you to /login. */
export function AppShell({ children }: { children: ReactNode }) {
  const [auth] = useStoredValue(STORAGE_KEYS.auth);
  const router = useRouter();

  useEffect(() => {
    if (auth !== NOT_HYDRATED && auth !== "1") router.replace("/login");
  }, [auth, router]);

  if (auth !== "1") return <ShellSkeleton />;

  return (
    <DashboardProvider>
      <ToastProvider>
        <Shell>{children}</Shell>
      </ToastProvider>
    </DashboardProvider>
  );
}
