// All dates are formatted in UTC so prerendered and client output always match.
const TZ = "UTC";

const currency0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const currency2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const integer = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const compactNum = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

const dateShort = new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short", day: "numeric" });
const dateMedium = new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short", day: "numeric", year: "numeric" });
const monthYear = new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short", year: "numeric" });
const monthShort = new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short" });
const time = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
const weekday = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short" });

export function formatCurrency(n: number, cents = false): string {
  return (cents ? currency2 : currency0).format(n);
}

/** $1,284 under 10K, then $12.9K / $4.2M. */
export function formatCurrencyCompact(n: number): string {
  if (Math.abs(n) < 10_000) return currency0.format(n);
  return `$${compactNum.format(n)}`;
}

export function formatNumber(n: number): string {
  return integer.format(n);
}

export function formatCompact(n: number): string {
  if (Math.abs(n) < 10_000) return integer.format(n);
  return compactNum.format(n);
}

export function formatPercent(n: number, digits = 1): string {
  return `${(n * 100).toFixed(digits)}%`;
}

/** Signed percentage change, e.g. "+12.4%" or "-3.0%". Uses a real minus sign. */
export function formatChange(n: number): string {
  if (!Number.isFinite(n)) return "New";
  const pct = Math.abs(n * 100).toFixed(1);
  if (pct === "0.0") return "0.0%";
  return `${n > 0 ? "+" : "−"}${pct}%`;
}

export function formatDate(ms: number): string {
  return dateMedium.format(ms);
}

export function formatDateShort(ms: number): string {
  return dateShort.format(ms);
}

export function formatMonthYear(ms: number): string {
  return monthYear.format(ms);
}

export function formatMonth(ms: number): string {
  return monthShort.format(ms);
}

export function formatTime(ms: number): string {
  return time.format(ms);
}

export function formatDateTime(ms: number): string {
  return `${dateMedium.format(ms)}, ${time.format(ms)}`;
}

export function formatWeekdayDate(ms: number): string {
  return `${weekday.format(ms)}, ${dateMedium.format(ms)}`;
}

/** "3 days ago" relative to a fixed reference time (the dataset's end). */
export function formatRelative(ms: number, now: number): string {
  const days = Math.floor((now - ms) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30.4);
  if (months < 12) return `${months} ${months === 1 ? "month" : "months"} ago`;
  const years = Math.floor(days / 365);
  return `${years} ${years === 1 ? "year" : "years"} ago`;
}

export function toIsoDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
