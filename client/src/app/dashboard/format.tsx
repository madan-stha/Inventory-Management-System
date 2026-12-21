import type { BucketInterval } from "@inventory/shared";
import { ArrowDown, ArrowUp } from "lucide-react";

const currencyFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const compactCurrencyFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

const wholeCurrencyFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export const formatCurrency = (value: number) => currencyFormat.format(value);
export const formatCompactCurrency = (value: number) =>
  compactCurrencyFormat.format(value);

/** For headline figures, where cents are noise. */
export const formatWholeCurrency = (value: number) =>
  wholeCurrencyFormat.format(value);

// Buckets are midnight UTC, so format in UTC to avoid showing the day before.
const utc = { timeZone: "UTC" } as const;

/** Short axis label for a day/week/month bucket. */
export const formatBucketTick = (iso: string, interval: BucketInterval) =>
  new Date(iso).toLocaleDateString(
    "en-US",
    interval === "month"
      ? { ...utc, month: "short" }
      : { ...utc, month: "short", day: "numeric" }
  );

/** Full label for a bucket, used in tooltips and footers. */
export const formatBucketLabel = (iso: string, interval: BucketInterval) => {
  const date = new Date(iso);
  if (interval === "month") {
    return date.toLocaleDateString("en-US", {
      ...utc,
      month: "long",
      year: "numeric",
    });
  }
  const day = date.toLocaleDateString("en-US", { ...utc, dateStyle: "medium" });
  return interval === "week" ? `Week of ${day}` : day;
};

export const formatPeriod = (startIso: string, endIso: string) => {
  const options = { month: "short", day: "numeric", year: "numeric" } as const;
  return `${new Date(startIso).toLocaleDateString("en-US", options)} – ${new Date(
    endIso
  ).toLocaleDateString("en-US", options)}`;
};

type ChangeBadgeProps = {
  /** Percent change vs the previous period; null when there is nothing to compare. */
  change: number | null;
  /** For costs: a rise is bad news, so show it in red. */
  invert?: boolean;
};

export const ChangeBadge = ({ change, invert = false }: ChangeBadgeProps) => {
  if (change === null) {
    return (
      <span
        className="text-xs text-faint"
        title="No data for the previous period"
      >
        —
      </span>
    );
  }
  const good = invert ? change <= 0 : change >= 0;
  const Icon = change >= 0 ? ArrowUp : ArrowDown;
  return (
    <span
      className={`inline-flex items-center gap-0.5 whitespace-nowrap rounded-full px-1.5 py-0.5 text-xs font-semibold ${
        good ? "bg-brand-soft text-brand" : "bg-danger-soft text-danger"
      }`}
      title="Compared with the previous period of the same length"
    >
      <Icon className="h-3 w-3" aria-hidden />
      {change > 0 ? "+" : ""}
      {change.toFixed(1)}%
    </span>
  );
};
