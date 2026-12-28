import { describe, expect, it } from "vitest";
import type { Product } from "@inventory/shared";
import { prisma } from "../src/lib/prisma";
import { api, countRecords, createProduct, stockOf } from "./helpers";

const names = (body: { items: Product[] }) => body.items.map((p) => p.name);

describe("creating a product", () => {
  it("generates a SKU and puts the opening stock in the history", async () => {
    const product = await createProduct({ stockQuantity: 8 });
    expect(product).toMatchObject({ price: 10, reorderLevel: 10 });
    expect(product.sku).toMatch(/^SKU-[0-9A-F]{8}$/);

    const history = await api.get(`/products/${product.productId}/movements`);
    expect(history.body.items).toHaveLength(1);
    expect(history.body.items[0]).toMatchObject({
      reason: "OPENING_STOCK",
      quantityChange: 8,
      stockAfter: 8,
    });
  });

  it("reports a SKU that's already used against the field", async () => {
    await createProduct({ sku: "FERN-1" });
    const res = await api
      .post("/products")
      .send({ name: "Moss", price: 1, stockQuantity: 5, sku: "FERN-1" })
      .expect(409);
    expect(res.body.details.fieldErrors).toHaveProperty("sku");
    expect(await prisma.products.count()).toBe(1);
    expect((await countRecords()).movements).toBe(1);
  });

  it("reports every invalid field", async () => {
    const res = await api
      .post("/products")
      .send({ name: " ", price: -1, stockQuantity: 1.5, supplierId: "x" })
      .expect(400);
    expect(Object.keys(res.body.details.fieldErrors).sort()).toEqual([
      "name",
      "price",
      "stockQuantity",
    ]);
  });

  it("rejects a supplier that doesn't exist", async () => {
    const res = await api
      .post("/products")
      .send({ name: "Moss", price: 1, stockQuantity: 0, supplierId: "nobody" })
      .expect(400);
    expect(res.body.details.fieldErrors).toHaveProperty("supplierId");
  });
});

describe("editing a product", () => {
  it("changes the given fields, and null clears an optional one", async () => {
    const { productId } = await createProduct({ category: "Ferns" });
    const res = await api
      .patch(`/products/${productId}`)
      .send({ price: 12.34, category: null })
      .expect(200);
    expect(res.body).toMatchObject({
      name: "Fern",
      price: 12.34,
      category: null,
    });
  });

  it("doesn't allow the stock to be edited directly", async () => {
    const { productId } = await createProduct();
    await api
      .patch(`/products/${productId}`)
      .send({ stockQuantity: 500 })
      .expect(400);
    expect(await stockOf(productId)).toBe(10);
  });
});

describe("archiving a product", () => {
  it("hides it, blocks changes and keeps the history until restored", async () => {
    const { productId } = await createProduct();
    await api.post("/sales").send({ productId, quantity: 1 }).expect(201);

    await api.delete(`/products/${productId}`).expect(200);

    expect((await api.get("/products")).body.total).toBe(0);
    expect((await api.get("/products?status=archived")).body.total).toBe(1);
    const history = await api.get(`/products/${productId}/movements`);
    expect(history.body.total).toBe(2);

    const change = { productId, quantity: 1 };
    await api.post("/sales").send(change).expect(409);
    await api
      .post("/purchases")
      .send({ ...change, unitCost: 1 })
      .expect(409);
    await api
      .post("/stock-adjustments")
      .send({ productId, quantityChange: 1, reason: "LOST" })
      .expect(409);
    await api.patch(`/products/${productId}`).send({ price: 1 }).expect(409);
    expect(await stockOf(productId)).toBe(9);

    await api.post(`/products/${productId}/restore`).expect(200);
    await api.post("/sales").send(change).expect(201);
    expect(await stockOf(productId)).toBe(8);
  });
});

describe("listing products", () => {
  it("filters, sorts and pages", async () => {
    const { supplierId } = await prisma.suppliers.create({
      data: { name: "Greenleaf" },
    });
    await createProduct({ name: "Aloe", sku: "SUC-1", category: "Succulents" });
    // Exactly at its reorder level, which counts as low.
    await createProduct({ name: "Birch", price: 50, reorderLevel: 10 });
    await createProduct({ name: "Cedar", price: 30, reorderLevel: 9 });
    await createProduct({ name: "Dill", reorderLevel: 0, supplierId });
    await prisma.products.updateMany({
      where: { name: "Aloe" },
      data: { reorderLevel: 0 },
    });

    const list = async (query: string) =>
      names((await api.get(`/products?${query}`).expect(200)).body);

    expect(await list("")).toEqual(["Aloe", "Birch", "Cedar", "Dill"]);
    expect(await list("search=CED")).toEqual(["Cedar"]);
    expect(await list("search=suc-1")).toEqual(["Aloe"]);
    expect(await list("category=succulents")).toEqual(["Aloe"]);
    expect(await list(`supplierId=${supplierId}`)).toEqual(["Dill"]);
    expect(await list("lowStock=true")).toEqual(["Birch"]);
    expect((await list("sortBy=price&sortOrder=desc")).slice(0, 2)).toEqual([
      "Birch",
      "Cedar",
    ]);
    expect(await list("page=2&pageSize=3")).toEqual(["Dill"]);
    await api.get("/products?pageSize=1000").expect(400);
  });
});

describe("errors", () => {
  it("answers with JSON for unknown routes, products and bad JSON", async () => {
    await api.get("/nope").expect(404).expect("Content-Type", /json/);
    await api.get("/products/missing").expect(404);
    await api
      .post("/products")
      .set("Content-Type", "application/json")
      .send("{oops")
      .expect(400);
  });
});
