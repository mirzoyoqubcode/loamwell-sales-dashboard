import clsx from "clsx";

/** Loamwell mark: a thrown clay vessel. Inline SVG, no external images. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={clsx("shrink-0", className)}>
      <rect width="32" height="32" rx="9" fill="#9fd8c0" />
      <path
        d="M12.2 6.5h7.6v2.6c0 1.2.7 2 1.7 2.8 2.4 1.8 3.9 4.3 3.9 7.4 0 4.6-4.2 7.4-9.4 7.4s-9.4-2.8-9.4-7.4c0-3.1 1.5-5.6 3.9-7.4 1-.8 1.7-1.6 1.7-2.8V6.5Z"
        fill="#12302a"
      />
      <path d="M10.6 17.2h10.8" stroke="#9fd8c0" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M11.4 6.5h9.2" stroke="#12302a" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
