"use client";

import clsx from "clsx";
import { Check, ChevronDown, LogOut, Monitor, Moon, Settings, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { useProfile } from "@/lib/app-state";
import { initials } from "@/lib/format";
import { STORAGE_KEYS, writeStorage } from "@/lib/storage";
import { useTheme, type ThemePreference } from "@/lib/theme";

const THEMES: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "Match system", icon: Monitor },
];

export function UserMenu() {
  const [profile] = useProfile();
  const { preference, setPreference } = useTheme();
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const onToggle = (e: Event) => {
      const open = (e as ToggleEvent).newState === "open";
      buttonRef.current?.setAttribute("aria-expanded", String(open));
      if (open) menu.querySelector<HTMLElement>('[role^="menuitem"]')?.focus();
    };
    menu.addEventListener("toggle", onToggle);
    return () => menu.removeEventListener("toggle", onToggle);
  }, []);

  function close() {
    menuRef.current?.hidePopover();
    buttonRef.current?.focus();
  }

  function onMenuKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? []);
    const i = items.indexOf(document.activeElement as HTMLElement);
    let next = -1;
    if (e.key === "ArrowDown") next = (i + 1) % items.length;
    else if (e.key === "ArrowUp") next = (i - 1 + items.length) % items.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = items.length - 1;
    else if (e.key === "Tab") {
      menuRef.current?.hidePopover();
      return;
    }
    if (next >= 0) {
      e.preventDefault();
      items[next]?.focus();
    }
  }

  function signOut() {
    menuRef.current?.hidePopover();
    writeStorage(STORAGE_KEYS.auth, null);
    router.replace("/login");
  }

  const itemClass =
    "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm text-ink outline-none transition-colors hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-2 focus-visible:-outline-offset-2";

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        popoverTarget="user-menu"
        aria-haspopup="menu"
        aria-controls="user-menu"
        aria-label={`Account menu for ${profile.name}`}
        className="flex h-10 items-center gap-2.5 rounded-xl pl-1 pr-2 transition-colors hover:bg-surface-2 md:pr-2.5"
      >
        <span
          aria-hidden
          className="flex size-8 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-ink"
        >
          {initials(profile.name)}
        </span>
        <span className="hidden text-left leading-tight md:inline">
          <span className="block max-w-36 truncate text-[13px] font-semibold text-ink">{profile.name}</span>
          <span className="block max-w-36 truncate text-xs text-muted">{profile.role}</span>
        </span>
        <ChevronDown aria-hidden className="hidden size-4 text-muted md:block" />
      </button>

      <div
        ref={menuRef}
        id="user-menu"
        popover="auto"
        role="menu"
        aria-label="Account"
        onKeyDown={onMenuKeyDown}
        className="menu fixed right-4 top-[60px] w-64 lg:right-6"
      >
        <div className="border-b border-line px-2.5 pb-2.5 pt-1.5">
          <p className="truncate text-sm font-semibold text-ink">{profile.name}</p>
          <p className="truncate text-xs text-muted">{profile.email}</p>
        </div>
        <div className="py-1.5">
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            className={itemClass}
            onClick={() => {
              close();
              router.push("/settings");
            }}
          >
            <Settings aria-hidden className="size-4 text-ink-2" />
            Settings
          </button>
        </div>
        <div role="group" aria-label="Theme" className="border-t border-line py-1.5">
          <p className="px-2.5 pb-1 pt-1 text-xs font-semibold text-muted">Theme</p>
          {THEMES.map((t) => {
            const Icon = t.icon;
            const checked = preference === t.value;
            return (
              <button
                key={t.value}
                type="button"
                role="menuitemradio"
                aria-checked={checked}
                tabIndex={-1}
                className={itemClass}
                onClick={() => setPreference(t.value)}
              >
                <Icon aria-hidden className="size-4 text-ink-2" />
                <span className="flex-1">{t.label}</span>
                <Check aria-hidden className={clsx("size-4 text-accent-text", checked ? "opacity-100" : "opacity-0")} strokeWidth={2.5} />
              </button>
            );
          })}
        </div>
        <div className="border-t border-line pt-1.5">
          <button type="button" role="menuitem" tabIndex={-1} className={itemClass} onClick={signOut}>
            <LogOut aria-hidden className="size-4 text-ink-2" />
            Sign out
          </button>
        </div>
      </div>
    </>
  );
}
