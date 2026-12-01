import { BrandMark } from "./BrandMark";

function Block({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-lg bg-surface-3 ${className}`} />;
}

/** Shown while the demo checks the sign-in flag and generates its data. Matches the real layout to avoid a jump. */
export function ShellSkeleton() {
  return (
    <div className="min-h-dvh" aria-busy="true">
      <p className="sr-only" role="status">
        Loading the dashboard
      </p>
      <div className="fixed inset-y-0 left-0 hidden w-[248px] bg-sidebar px-5 lg:block">
        <div className="flex h-16 items-center gap-2.5">
          <BrandMark className="size-8" />
          <div className="h-4 w-28 rounded bg-white/10" />
        </div>
        <div className="mt-3 space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-10 rounded-lg bg-white/[0.05]" />
          ))}
        </div>
      </div>
      <div className="lg:pl-[248px]">
        <div className="flex h-16 items-center gap-3 border-b border-line px-4 sm:px-6 lg:px-8">
          <Block className="h-10 w-full max-w-[440px] rounded-xl" />
          <Block className="ml-auto size-9 rounded-full" />
        </div>
        <div className="mx-auto max-w-[1360px] px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
          <Block className="h-8 w-48" />
          <Block className="mt-3 h-4 w-80 max-w-full" />
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-[150px] rounded-2xl border border-line bg-surface p-5">
                <Block className="h-3 w-24" />
                <Block className="mt-4 h-7 w-32" />
                <Block className="mt-6 h-8 w-full" />
              </div>
            ))}
          </div>
          <div className="mt-4 h-[380px] rounded-2xl border border-line bg-surface" />
        </div>
      </div>
    </div>
  );
}
