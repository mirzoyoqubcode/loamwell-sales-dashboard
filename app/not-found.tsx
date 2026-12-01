import Link from "next/link";
import { BrandMark } from "@/components/shell/BrandMark";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <BrandMark className="size-10" />
      <h1 className="mt-6 font-display text-[28px] font-semibold tracking-[-0.02em] text-ink">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-ink-2">This page is not part of the Loamwell demo.</p>
      <Link
        href="/overview"
        className="mt-6 inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-ink hover:bg-accent-hover"
      >
        Go to the overview
      </Link>
      <p className="mt-10 text-xs text-muted">Demo project by Mirzoyoqub R. Fake data.</p>
    </main>
  );
}
