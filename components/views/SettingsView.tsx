"use client";

import clsx from "clsx";
import { Monitor, Moon, RotateCcw, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { DEFAULT_PROFILE, useProfile, type Profile } from "@/lib/app-state";
import { STORAGE_KEYS, writeStorage } from "@/lib/storage";
import { useTheme, type ThemePreference } from "@/lib/theme";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { SelectField, inputClass } from "@/components/ui/Fields";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/Toast";

const ROLES = ["Store manager", "Operations lead", "Analyst", "Customer support"];

const THEME_OPTIONS: { value: ThemePreference; label: string; hint: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", hint: "Pale sage background", icon: Sun },
  { value: "dark", label: "Dark", hint: "Easier on the eyes at night", icon: Moon },
  { value: "system", label: "Match system", hint: "Follows your device setting", icon: Monitor },
];

function ThemePreview({ mode }: { mode: ThemePreference }) {
  const light = (
    <span className="flex h-full w-full overflow-hidden">
      <span className="block w-1/4 bg-[#12302a]" />
      <span className="block flex-1 space-y-1.5 bg-[#eef1ed] p-2">
        <span className="block h-2 w-1/2 rounded-sm bg-[#c6cec7]" />
        <span className="block h-6 rounded bg-[#fcfcfb] ring-1 ring-[#e0e5df]" />
        <span className="block h-2 w-3/4 rounded-sm bg-[#2a78d6]/70" />
      </span>
    </span>
  );
  const dark = (
    <span className="flex h-full w-full overflow-hidden">
      <span className="block w-1/4 bg-[#0f241e]" />
      <span className="block flex-1 space-y-1.5 bg-[#0e1211] p-2">
        <span className="block h-2 w-1/2 rounded-sm bg-[#3d4541]" />
        <span className="block h-6 rounded bg-[#181c1a] ring-1 ring-[#2a302d]" />
        <span className="block h-2 w-3/4 rounded-sm bg-[#3987e5]/80" />
      </span>
    </span>
  );
  if (mode === "light") return light;
  if (mode === "dark") return dark;
  return (
    <span className="relative block h-full w-full">
      {light}
      <span className="absolute inset-0 block [clip-path:polygon(100%_0,100%_100%,0_100%)]">{dark}</span>
    </span>
  );
}

function ProfileForm() {
  const [profile, setProfile] = useProfile();
  const toast = useToast();
  const [draft, setDraft] = useState<Profile>(profile);
  const [errors, setErrors] = useState<Partial<Record<keyof Profile, string>>>({});

  const dirty = JSON.stringify(draft) !== JSON.stringify(profile);

  function set<K extends keyof Profile>(key: K, value: Profile[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!draft.name.trim()) next.name = "Enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) next.email = "Enter an email address like name@example.com.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    const clean = { ...draft, name: draft.name.trim(), email: draft.email.trim() };
    setProfile(clean);
    setDraft(clean);
    toast("Profile saved");
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="grid gap-4 px-5 pb-5 pt-4 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-name" className="text-[13px] font-medium text-ink">
            Full name
          </label>
          <input
            id="profile-name"
            value={draft.name}
            onChange={(e) => set("name", e.target.value)}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "profile-name-error" : undefined}
            autoComplete="name"
            className={clsx(inputClass, "mt-1.5", errors.name && "border-bad-text")}
          />
          {errors.name && (
            <p id="profile-name-error" className="mt-1.5 text-xs text-bad-text">
              {errors.name}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="profile-email" className="text-[13px] font-medium text-ink">
            Email
          </label>
          <input
            id="profile-email"
            type="email"
            value={draft.email}
            onChange={(e) => set("email", e.target.value)}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "profile-email-error" : undefined}
            autoComplete="email"
            className={clsx(inputClass, "mt-1.5", errors.email && "border-bad-text")}
          />
          {errors.email && (
            <p id="profile-email-error" className="mt-1.5 text-xs text-bad-text">
              {errors.email}
            </p>
          )}
        </div>
        <SelectField label="Role" value={draft.role} onChange={(e) => set("role", e.target.value)}>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </SelectField>
        <div className="flex items-end">
          <label className="flex cursor-pointer items-start gap-3 rounded-lg py-1.5">
            <input
              type="checkbox"
              checked={draft.weeklySummary}
              onChange={(e) => set("weeklySummary", e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]"
            />
            <span className="text-[13px] leading-5 text-ink">
              Weekly sales summary by email
              <span className="block text-xs text-muted">Shown for the demo only, nothing is sent.</span>
            </span>
          </label>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">
        <Button
          variant="ghost"
          disabled={!dirty}
          onClick={() => {
            setDraft(profile);
            setErrors({});
          }}
        >
          Discard changes
        </Button>
        <Button type="submit" variant="primary" disabled={!dirty}>
          Save changes
        </Button>
      </div>
    </form>
  );
}

function AppearanceCard() {
  const { preference, setPreference } = useTheme();
  return (
    <Card labelledBy="appearance-heading">
      <CardHeader id="appearance-heading" title="Appearance" description="Saved in this browser and applied on every page." />
      <fieldset className="px-5 pb-5 pt-4">
        <legend className="sr-only">Theme</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {THEME_OPTIONS.map((t) => {
            const Icon = t.icon;
            const checked = preference === t.value;
            return (
              <label
                key={t.value}
                className={clsx(
                  "group cursor-pointer rounded-xl border p-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
                  checked ? "border-accent bg-accent-soft" : "border-line hover:border-line-strong",
                )}
              >
                <input
                  type="radio"
                  name="theme"
                  value={t.value}
                  checked={checked}
                  onChange={() => setPreference(t.value)}
                  className="sr-only"
                />
                <span aria-hidden className="block h-16 overflow-hidden rounded-lg ring-1 ring-line">
                  <ThemePreview mode={t.value} />
                </span>
                <span className="mt-3 flex items-center gap-2 text-[13px] font-semibold text-ink">
                  <Icon aria-hidden className="size-4 text-ink-2" />
                  {t.label}
                </span>
                <span className="mt-0.5 block text-xs text-muted">{t.hint}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </Card>
  );
}

export function SettingsView() {
  const router = useRouter();

  function resetDemo() {
    for (const key of Object.values(STORAGE_KEYS)) writeStorage(key, null);
    router.replace("/login");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Your profile and how the dashboard looks. Everything is saved in this browser only."
      />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          <Card labelledBy="profile-heading">
            <CardHeader id="profile-heading" title="Profile" description="Your name and role appear in the top bar." />
            <ProfileForm />
          </Card>
          <AppearanceCard />
        </div>
        <Card labelledBy="demo-heading" className="h-fit">
          <CardHeader id="demo-heading" title="About this demo" />
          <div className="space-y-3 px-5 pb-5 pt-3 text-[13px] text-ink-2">
            <p>
              Loamwell is a fictional shop. Its orders, customers and products are generated from a fixed seed, so you see the same data on every visit.
            </p>
            <p>There is no server and no real sign-in. Nothing you change here leaves your browser.</p>
            <p className="text-muted">Demo project by Mirzoyoqub R. Fake data.</p>
            <Button variant="danger" onClick={resetDemo} icon={<RotateCcw aria-hidden className="size-4" />} className="mt-2">
              Reset demo and sign out
            </Button>
            <p className="text-xs text-muted">
              Resets your profile to {DEFAULT_PROFILE.name}, the theme to match your system, and the sidebar to expanded.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
