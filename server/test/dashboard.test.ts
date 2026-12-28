import { randomUUID } from "crypto";
import { describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma";
import {
  getDashboardMetrics,
  resolvePeriod,
} from "../src/services/dashboardService";
import { api, createProduct } from "./helpers";

const NOW = new Date("2026-06-15T12:00:00Z");

const addSale = (productId: string, timestamp: string, totalAmount: number) =>
  prisma.sales.create({
    data: {
      saleId: randomUUID(),
      productId,
      timestamp: new Date(timestamp),
      quantity: 1,
      unitPrice: totalAmount,
      totalAmount,
    },
  });

describe("resolvePeriod", () => {
  it.each([
    ["7d", "2026-06-09", "day"],
    ["30d", "2026-05-17", "day"],
    ["90d", "2026-03-18", "week"],
    ["12m", "2025-07-01", "month"],
  ] as const)("%s starts on %s", (range, start, interval) => {
    const period = resolvePeriod(range, NOW);
    expect(period.start.toISOString()).toBe(`${start}T00:00:00.000Z`);
    expect(period.interval).toBe(interval);
    // The comparison period is exactly as long.
    expect(+period.start - +period.previousStart).toBe(+NOW - +period.start);
  });
});

describe("dashboard figures", () => {
  it("compares the period with the one before it", async () => {
    const { productId } = await createProduct({ price: 10, stockQuantity: 4 });
    await addSale(productId, "2026-06-09T00:00:00Z", 60); // first moment of 7d
    await addSale(productId, "2026-06-15T11:59:59Z", 90);
    await addSale(productId, "2026-06-08T23:59:59Z", 100); // the period before
    await addSale(productId, "2026-06-01T00:00:00Z", 999); // earlier than both

    const data = await getDashboardMetrics("7d", NOW);

    expect(data.kpis.revenue).toEqual({
      current: 150,
      previous: 100,
      changePercent: 50,
    });
    expect(data.kpis.averageSale.current).toBe(75);
    // One entry a day, quiet days included.
    expect(data.salesSeries.map((day) => day.revenue)).toEqual([
      60, 0, 0, 0, 0, 0, 90,
    ]);
    expect(data.popularProducts).toMatchObject([
      { productId, unitsSold: 2, revenue: 150 },
    ]);
    expect(data.inventory).toEqual({
      stockValue: 40,
      productCount: 1,
      outOfStock: 0,
      lowStock: 1,
    });
  });

  it("has no percentage when there was nothing to compare with", async () => {
    const { productId } = await createProduct();
    await addSale(productId, "2026-06-15T10:00:00Z", 20);
    const { kpis } = await getDashboardMetrics("7d", NOW);
    expect(kpis.revenue.changePercent).toBeNull();
  });

  it("includes a sale and a purchase as soon as they're recorded", async () => {
    const { productId } = await createProduct({ price: 7.5 });
    await api.post("/sales").send({ productId, quantity: 2 }).expect(201);
    await api
      .post("/purchases")
      .send({ productId, quantity: 3, unitCost: 2 })
      .expect(201);

    const { body } = await api.get("/dashboard?range=30d").expect(200);

    expect(body.kpis.revenue.current).toBe(15);
    expect(body.kpis.unitsSold.current).toBe(2);
    expect(body.kpis.purchases.current).toBe(6);
  });

  it("rejects an unknown range", async () => {
    await api.get("/dashboard?range=5y").expect(400);
  });
});
