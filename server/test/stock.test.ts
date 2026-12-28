import { describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma";
import { api, countRecords, createProduct, stockOf } from "./helpers";

describe("POST /sales", () => {
  it("lowers the stock and records the sale and the movement", async () => {
    const { productId } = await createProduct({ stockQuantity: 10 });

    const res = await api
      .post("/sales")
      .send({ productId, quantity: 3, unitPrice: 19.99, note: "Walk-in" })
      .expect(201);

    expect(res.body.product.stockQuantity).toBe(7);
    expect(res.body.movement).toMatchObject({
      type: "SALE",
      quantityChange: -3,
      stockAfter: 7,
      unitAmount: 19.99,
      totalAmount: 59.97,
      note: "Walk-in",
    });
    expect(await stockOf(productId)).toBe(7);
    const sale = await prisma.sales.findFirstOrThrow({ where: { productId } });
    expect(sale.totalAmount.toFixed(2)).toBe("59.97");
  });

  it("uses the product's price when none is given", async () => {
    const { productId } = await createProduct({ price: 12.5 });
    const res = await api
      .post("/sales")
      .send({ productId, quantity: 2 })
      .expect(201);
    expect(res.body.movement).toMatchObject({
      unitAmount: 12.5,
      totalAmount: 25,
    });
  });

  it("can sell the last unit", async () => {
    const { productId } = await createProduct({ stockQuantity: 2 });
    await api.post("/sales").send({ productId, quantity: 2 }).expect(201);
    expect(await stockOf(productId)).toBe(0);
  });

  it("refuses to sell more than is in stock, and changes nothing", async () => {
    const { productId } = await createProduct({ stockQuantity: 2 });
    const before = await countRecords();

    const res = await api
      .post("/sales")
      .send({ productId, quantity: 3 })
      .expect(409);

    expect(res.body.details).toEqual({ available: 2, requested: 3 });
    expect(await stockOf(productId)).toBe(2);
    expect(await countRecords()).toEqual(before);
  });

  it("never oversells when sales arrive together", async () => {
    const { productId } = await createProduct({ stockQuantity: 5 });

    const results = await Promise.all(
      Array.from({ length: 8 }, () =>
        api.post("/sales").send({ productId, quantity: 1 })
      )
    );

    const statuses = results.map((res) => res.status).sort();
    expect(statuses).toEqual([201, 201, 201, 201, 201, 409, 409, 409]);
    expect(await stockOf(productId)).toBe(0);
    expect((await countRecords()).sales).toBe(5);
  });

  it("undoes the stock change when the sale can't be saved", async () => {
    const { productId } = await createProduct({ stockQuantity: 1_000_000 });
    const before = await countRecords();

    // The total is more than the database column can hold.
    await api
      .post("/sales")
      .send({ productId, quantity: 1_000_000, unitPrice: 1_000_000 })
      .expect(400);

    expect(await stockOf(productId)).toBe(1_000_000);
    expect(await countRecords()).toEqual(before);
  });

  it.each([
    ["zero", { quantity: 0 }, "quantity"],
    ["a negative quantity", { quantity: -1 }, "quantity"],
    ["part of a unit", { quantity: 1.5 }, "quantity"],
    ["a negative price", { quantity: 1, unitPrice: -1 }, "unitPrice"],
    ["fractions of a cent", { quantity: 1, unitPrice: 1.005 }, "unitPrice"],
  ])("rejects %s", async (_case, body, field) => {
    const { productId } = await createProduct();
    const res = await api
      .post("/sales")
      .send({ productId, ...body })
      .expect(400);
    expect(Object.keys(res.body.details.fieldErrors)).toEqual([field]);
    expect(await stockOf(productId)).toBe(10);
  });

  it("returns 404 for a product that doesn't exist", async () => {
    await api
      .post("/sales")
      .send({ productId: "missing", quantity: 1 })
      .expect(404);
  });
});

describe("POST /purchases", () => {
  it("raises the stock and records the cost", async () => {
    const { productId } = await createProduct({ stockQuantity: 0 });

    const res = await api
      .post("/purchases")
      .send({ productId, quantity: 12, unitCost: 4.25 })
      .expect(201);

    expect(res.body.movement).toMatchObject({
      type: "PURCHASE",
      quantityChange: 12,
      stockAfter: 12,
      unitAmount: 4.25,
      totalAmount: 51,
    });
    expect(await stockOf(productId)).toBe(12);
  });

  it("needs a unit cost", async () => {
    const { productId } = await createProduct();
    const res = await api
      .post("/purchases")
      .send({ productId, quantity: 1 })
      .expect(400);
    expect(res.body.details.fieldErrors).toHaveProperty("unitCost");
  });
});

describe("POST /stock-adjustments", () => {
  it.each([
    ["adds", 4, 14],
    ["removes", -4, 6],
  ])("%s stock with a reason", async (_verb, quantityChange, stockAfter) => {
    const { productId } = await createProduct();
    const res = await api
      .post("/stock-adjustments")
      .send({ productId, quantityChange, reason: "COUNT_CORRECTION" })
      .expect(201);
    expect(res.body.movement).toMatchObject({
      type: "ADJUSTMENT",
      quantityChange,
      stockAfter,
      reason: "COUNT_CORRECTION",
      totalAmount: null,
    });
    expect(await stockOf(productId)).toBe(stockAfter);
  });

  it("can't take the stock below zero", async () => {
    const { productId } = await createProduct({ stockQuantity: 3 });
    await api
      .post("/stock-adjustments")
      .send({ productId, quantityChange: -4, reason: "LOST" })
      .expect(409);
    expect(await stockOf(productId)).toBe(3);
  });

  it('needs a note when the reason is "Other"', async () => {
    const { productId } = await createProduct();
    const body = { productId, quantityChange: 1, reason: "OTHER" };
    const res = await api.post("/stock-adjustments").send(body).expect(400);
    expect(res.body.details.fieldErrors).toHaveProperty("note");
    await api
      .post("/stock-adjustments")
      .send({ ...body, note: "Found in the back" })
      .expect(201);
  });
});

describe("GET /products/:productId/movements", () => {
  it("lists the history newest first, by page and by type", async () => {
    const { productId } = await createProduct({ stockQuantity: 5 });
    await api.post("/sales").send({ productId, quantity: 1 }).expect(201);
    await api
      .post("/purchases")
      .send({ productId, quantity: 6, unitCost: 1 })
      .expect(201);
    const url = `/products/${productId}/movements`;

    const all = await api.get(url).expect(200);
    expect(
      all.body.items.map((m: { type: string; stockAfter: number }) => [
        m.type,
        m.stockAfter,
      ])
    ).toEqual([
      ["PURCHASE", 10],
      ["SALE", 4],
      ["ADJUSTMENT", 5],
    ]);

    const secondPage = await api.get(`${url}?page=2&pageSize=2`).expect(200);
    expect(secondPage.body).toMatchObject({ total: 3, totalPages: 2, page: 2 });
    expect(secondPage.body.items).toHaveLength(1);

    const sales = await api.get(`${url}?type=SALE`).expect(200);
    expect(sales.body.total).toBe(1);
    await api.get(`${url}?type=GIFT`).expect(400);
  });
});
