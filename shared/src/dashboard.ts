import { z } from "zod";

export const dashboardRanges = ["7d", "30d", "90d", "12m"] as const;
export type DashboardRange = (typeof dashboardRanges)[number];

export const dashboardRangeLabels: Record<DashboardRange, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  "12m": "Last 12 months",
};

export const dashboardQuerySchema = z.object({
  range: z
    .enum(dashboardRanges, {
      error: `Range must be one of: ${dashboardRanges.join(", ")}`,
    })
    .default("30d"),
});
export type DashboardQuery = z.infer<typeof dashboardQuerySchema>;

export type BucketInterval = "day" | "week" | "month";

/** A figure for the selected period compared with the period before it. */
export interface Kpi {
  current: number;
  previous: number;
  /** null when the previous period was 0, so a percentage means nothing. */
  changePercent: number | null;
}

export interface DashboardMetrics {
  range: {
    key: DashboardRange;
    interval: BucketInterval;
    /** Inclusive start of the period (ISO, UTC). */
    start: string;
    /** Exclusive end of the period: the time of the request. */
    end: string;
    /** Start of the equally long period before it. */
    previousStart: string;
  };
  kpis: {
    revenue: Kpi;
    sales: Kpi;
    unitsSold: Kpi;
    averageSale: Kpi;
    purchases: Kpi;
    unitsPurchased: Kpi;
    expenses: Kpi;
  };
  salesSeries: {
    date: string;
    revenue: number;
    sales: number;
    units: number;
  }[];
  /** Has the same dates as salesSeries. */
  purchaseSeries: { date: string; total: number }[];
  expensesByCategory: { category: string; amount: number }[];
  popularProducts: {
    productId: string;
    sku: string;
    name: string;
    imageUrl: string | null;
    price: number;
    rating: number | null;
    stockQuantity: number;
    unitsSold: number;
    revenue: number;
  }[];
  /** Active products only. lowStock counts products at or below their reorder level. */
  inventory: {
    stockValue: number;
    productCount: number;
    outOfStock: number;
    lowStock: number;
  };
}

export interface Expense {
  expenseId: string;
  category: string;
  amount: number;
  timestamp: string;
}
