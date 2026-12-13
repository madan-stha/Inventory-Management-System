import type { BucketInterval } from "@inventory/shared";
import { TrendingDown, TrendingUp } from "lucide-react";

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

export const formatCurrency = (value: number) => currencyFormat.format(value);
export const formatCompactCurrency = (value: number) =>
  compactCurrencyFormat.format(value);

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
        className="text-sm text-gray-400"
        title="No data for the previous period"
      >
        —
      </span>
    );
  }
  const good = invert ? change <= 0 : change >= 0;
  const Icon = change >= 0 ? TrendingUp : TrendingDown;
  return (
    <span
      className={`inline-flex items-center text-sm font-medium ${
        good ? "text-green-600" : "text-red-500"
      }`}
      title="Compared with the previous period of the same length"
    >
      <Icon className="w-4 h-4 mr-1" aria-hidden />
      {change > 0 ? "+" : ""}
      {change.toFixed(1)}%
    </span>
  );
};
