import { Prisma } from "@prisma/client";
import type {
  BucketInterval,
  DashboardMetrics,
  DashboardRange,
  Kpi,
} from "@inventory/shared";
import { prisma } from "../lib/prisma";

const DAY_MS = 24 * 60 * 60 * 1000;

interface Period {
  start: Date;
  end: Date;
  previousStart: Date;
  interval: BucketInterval;
}

/**
 * Turns a range key into concrete dates (UTC). The period runs from the start
 * of the first day (or month) up to now, and is compared with the equally
 * long period just before it, so a half-finished day is never measured
 * against a whole one.
 */
export function resolvePeriod(range: DashboardRange, now = new Date()): Period {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const today = Date.UTC(year, month, now.getUTCDate());

  let start: number;
  let interval: BucketInterval;
  if (range === "12m") {
    start = Date.UTC(year, month - 11, 1);
    interval = "month";
  } else {
    const days = { "7d": 7, "30d": 30, "90d": 90 }[range];
    start = today - (days - 1) * DAY_MS;
    interval = range === "90d" ? "week" : "day";
  }

  const end = now.getTime();
  return {
    start: new Date(start),
    end: now,
    previousStart: new Date(start - (end - start)),
    interval,
  };
}

const kpi = (current: number, previous: number): Kpi => ({
  current,
  previous,
  changePercent:
    previous === 0
      ? null
      : Math.round(((current - previous) / previous) * 1000) / 10,
});

const round2 = (n: number) => Math.round(n * 100) / 100;

// Timestamps are stored as UTC "timestamp without time zone"; ISO strings cast
// to ::timestamp keep their UTC wall-clock time.
const ts = (date: Date) => Prisma.sql`${date.toISOString()}::timestamp`;

/**
 * Sums a column for the current and the previous period in one scan. Returns
 * SQL for two columns named <name> and <name>_prev.
 */
const currentAndPrevious = (
  expression: Prisma.Sql,
  name: string,
  period: Period
) => Prisma.sql`
  COALESCE(ROUND(SUM(${expression}) FILTER (WHERE "timestamp" >= ${ts(period.start)}), 2), 0)::float8 AS ${Prisma.raw(`"${name}"`)},
  COALESCE(ROUND(SUM(${expression}) FILTER (WHERE "timestamp" < ${ts(period.start)}), 2), 0)::float8 AS ${Prisma.raw(`"${name}_prev"`)}`;

const inBothPeriods = (period: Period) =>
  Prisma.sql`"timestamp" >= ${ts(period.previousStart)} AND "timestamp" < ${ts(period.end)}`;

type Totals = Record<string, number>;

export async function getDashboardMetrics(
  range: DashboardRange,
  now = new Date()
): Promise<DashboardMetrics> {
  const period = resolvePeriod(range, now);
  const unit = period.interval;
  const inPeriod = Prisma.sql`"timestamp" >= ${ts(period.start)} AND "timestamp" < ${ts(period.end)}`;
  // One row per day/week/month in the period, so quiet buckets show as 0.
  const buckets = Prisma.sql`
    generate_series(
      date_trunc(${unit}, ${ts(period.start)}),
      date_trunc(${unit}, ${ts(period.end)}),
      ('1 ' || ${unit})::interval
    ) AS b(bucket)`;

  const [
    [sales],
    [purchases],
    [expenses],
    salesSeries,
    purchaseSeries,
    expensesByCategory,
    popularProducts,
    [inventory],
  ] = await Promise.all([
    prisma.$queryRaw<Totals[]>`
      SELECT
        ${currentAndPrevious(Prisma.sql`"totalAmount"`, "revenue", period)},
        ${currentAndPrevious(Prisma.sql`1`, "count", period)},
        ${currentAndPrevious(Prisma.sql`"quantity"`, "units", period)}
      FROM "Sales" WHERE ${inBothPeriods(period)}`,
    prisma.$queryRaw<Totals[]>`
      SELECT
        ${currentAndPrevious(Prisma.sql`"totalCost"`, "total", period)},
        ${currentAndPrevious(Prisma.sql`"quantity"`, "units", period)}
      FROM "Purchases" WHERE ${inBothPeriods(period)}`,
    prisma.$queryRaw<Totals[]>`
      SELECT ${currentAndPrevious(Prisma.sql`"amount"`, "total", period)}
      FROM "Expenses" WHERE ${inBothPeriods(period)}`,
    prisma.$queryRaw<
      { date: Date; revenue: number; sales: number; units: number }[]
    >`
      SELECT b.bucket AS date,
             COALESCE(SUM(s."totalAmount"), 0)::float8 AS revenue,
             COUNT(s."saleId")::int AS sales,
             COALESCE(SUM(s."quantity"), 0)::int AS units
      FROM ${buckets}
      LEFT JOIN "Sales" s
        ON date_trunc(${unit}, s."timestamp") = b.bucket AND ${inPeriod}
      GROUP BY b.bucket ORDER BY b.bucket`,
    prisma.$queryRaw<{ date: Date; total: number }[]>`
      SELECT b.bucket AS date, COALESCE(SUM(p."totalCost"), 0)::float8 AS total
      FROM ${buckets}
      LEFT JOIN "Purchases" p
        ON date_trunc(${unit}, p."timestamp") = b.bucket AND ${inPeriod}
      GROUP BY b.bucket ORDER BY b.bucket`,
    prisma.$queryRaw<{ category: string; amount: number }[]>`
      SELECT "category", SUM("amount")::float8 AS amount
      FROM "Expenses" WHERE ${inPeriod}
      GROUP BY "category" ORDER BY amount DESC`,
    prisma.$queryRaw<DashboardMetrics["popularProducts"]>`
      SELECT p."productId", p."sku", p."name", p."imageUrl", p."price"::float8 AS price, p."rating",
             p."stockQuantity", SUM(s."quantity")::int AS "unitsSold",
             SUM(s."totalAmount")::float8 AS revenue
      FROM "Sales" s JOIN "Products" p ON p."productId" = s."productId"
      WHERE ${inPeriod}
      GROUP BY p."productId"
      ORDER BY "unitsSold" DESC, revenue DESC, p."name"
      LIMIT 10`,
    prisma.$queryRaw<DashboardMetrics["inventory"][]>`
      SELECT COALESCE(SUM("price" * "stockQuantity"), 0)::float8 AS "stockValue",
             COUNT(*)::int AS "productCount",
             COUNT(*) FILTER (WHERE "stockQuantity" = 0)::int AS "outOfStock",
             COUNT(*) FILTER (WHERE "stockQuantity" <= "reorderLevel")::int AS "lowStock"
      FROM "Products" WHERE "deletedAt" IS NULL`,
  ]);

  const averageSale = (revenue: number, count: number) =>
    count === 0 ? 0 : round2(revenue / count);

  return {
    range: {
      key: range,
      interval: period.interval,
      start: period.start.toISOString(),
      end: period.end.toISOString(),
      previousStart: period.previousStart.toISOString(),
    },
    kpis: {
      revenue: kpi(sales.revenue, sales.revenue_prev),
      sales: kpi(sales.count, sales.count_prev),
      unitsSold: kpi(sales.units, sales.units_prev),
      averageSale: kpi(
        averageSale(sales.revenue, sales.count),
        averageSale(sales.revenue_prev, sales.count_prev)
      ),
      purchases: kpi(purchases.total, purchases.total_prev),
      unitsPurchased: kpi(purchases.units, purchases.units_prev),
      expenses: kpi(expenses.total, expenses.total_prev),
    },
    salesSeries: salesSeries.map((row) => ({
      ...row,
      date: row.date.toISOString(),
    })),
    purchaseSeries: purchaseSeries.map((row) => ({
      ...row,
      date: row.date.toISOString(),
    })),
    expensesByCategory,
    popularProducts,
    inventory,
  };
}
