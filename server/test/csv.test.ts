import { describe, expect, it } from "vitest";
import { parseCsvNumber, type ImportRow } from "@inventory/shared";
import { prisma } from "../src/lib/prisma";
import {
  addUser,
  anonymous,
  api,
  countRecords,
  createProduct,
  signIn,
} from "./helpers";

const send = (rows: ImportRow[], dryRun = false) =>
  api.post("/products/import").send({ rows, dryRun });

const fern: ImportRow = { name: "Fern", price: "4.50", stockQuantity: "12" };

describe("reading numbers", () => {
  it.each([
    ["1234.5", 1234.5],
    ["$1,234.50", 1234.5],
    ["1.234,50 €", 1234.5],
    ["12,5", 12.5],
    ["1,234", 1234],
    ["1.234", 1234],
    ["1.234.567", 1234567],
    ["0.125", 0.125],
    ["0,125", 0.125],
    ["1234.567", 1234.567],
    ["-3", -3],
    ["", NaN],
    ["abc", NaN],
    ["1,23,4", NaN],
    ["1e5", NaN],
  ])("%s", (text, value) => {
    expect(parseCsvNumber(text)).toBe(value);
  });
});

describe("importing products", () => {
  it("adds every row with its opening stock in the history", async () => {
    await api.post("/suppliers").send({ name: "Alpine Nursery" }).expect(201);
    const res = await send([
      {
        sku: "fern-1",
        name: " Fern ",
        category: "Ferns",
        supplier: "alpine nursery",
        price: "$1,234.50",
        stockQuantity: "12",
        reorderLevel: "5",
        rating: "4,5",
        imageUrl: "https://example.com/fern.jpg",
      },
      { name: "Moss", price: "2", stockQuantity: "0", sku: "" },
    ]).expect(201);

    expect(res.body.created).toBe(2);
    const { body } = await api.get("/products").expect(200);
    expect(body.items).toMatchObject([
      {
        sku: "FERN-1",
        name: "Fern",
        category: "Ferns",
        supplier: { name: "Alpine Nursery" },
        price: 1234.5,
        stockQuantity: 12,
        reorderLevel: 5,
        rating: 4.5,
      },
      { name: "Moss", stockQuantity: 0, reorderLevel: 10, supplier: null },
    ]);
    expect(body.items[1].sku).toMatch(/^SKU-/);

    const history = await prisma.stockMovements.findMany();
    expect(history).toMatchObject([
      { reason: "OPENING_STOCK", quantityChange: 12, stockAfter: 12 },
    ]);
    expect(history[0].performedBy).not.toBeNull();
  });

  it("only checks the rows in a dry run", async () => {
    const res = await send([fern], true).expect(200);
    expect(res.body).toEqual({
      created: 0,
      rows: [{ errors: [], price: 4.5, stockQuantity: 12 }],
    });
    expect(await prisma.products.count()).toBe(0);
  });

  it("adds nothing if any row has a problem, and says which", async () => {
    await createProduct({ sku: "USED" });
    const archived = await createProduct({ sku: "OLD" });
    await api.delete(`/products/${archived.productId}`).expect(200);
    const before = await countRecords();

    const res = await send([
      fern,
      { price: "x", stockQuantity: "1.5" },
      { ...fern, sku: "used" },
      { ...fern, sku: "OLD" },
      { ...fern, sku: "NEW" },
      { ...fern, sku: "new" },
      { ...fern, supplier: "Nobody" },
    ]).expect(200);

    expect(res.body.created).toBe(0);
    const errors = res.body.rows.map((row: { errors: string[] }) => row.errors);
    expect(errors).toEqual([
      [],
      [
        "Name is missing",
        "Price must be a number",
        "Stock quantity must be a whole number",
      ],
      ["A product with SKU USED already exists"],
      ["A product with SKU OLD already exists"],
      [],
      ["SKU NEW is in the file more than once"],
      ['There\'s no supplier called "Nobody"'],
    ]);
    expect(res.body.rows[1].price).toBeNull();
    expect(await prisma.products.count()).toBe(2);
    expect(await countRecords()).toEqual(before);
  });

  it("takes 1,000 rows, but no more", async () => {
    const row = { ...fern, imageUrl: `https://example.com/${"a".repeat(500)}` };
    const rows = Array.from({ length: 1001 }, () => row);
    await send(rows).expect(400);
    await send(rows.slice(1)).expect(201);
    expect(await prisma.products.count()).toBe(1000);
    await send([]).expect(400);
  });

  it("refuses a request that's far too large", async () => {
    await send([{ ...fern, name: "a".repeat(5_000_000) }]).expect(413);
  });

  it("is for managers", async () => {
    const staff = await signIn((await addUser("STAFF")).email);
    await staff
      .post("/products/import")
      .send({ rows: [fern], dryRun: true })
      .expect(403);
  });
});

describe("exporting", () => {
  it("writes products that can be imported again", async () => {
    await createProduct({ name: 'Moss, "soft"', sku: "M-1", price: 2.5 });
    await createProduct({ name: "=1+1", sku: "X-1", stockQuantity: 3 });
    const archived = await createProduct({ name: "Gone" });
    await api.delete(`/products/${archived.productId}`).expect(200);

    const res = await api.get("/exports/products.csv").expect(200);
    expect(res.headers["content-type"]).toMatch(/text\/csv/);
    expect(res.headers["content-disposition"]).toMatch(
      /attachment; filename="products-\d{4}-\d\d-\d\d\.csv"/
    );
    expect(res.text.replace("\uFEFF", "").split("\r\n")).toEqual([
      "SKU,Name,Category,Supplier,Price,Stock,Reorder level,Rating,Image URL",
      // The apostrophe stops spreadsheets from running it as a formula.
      "X-1,'=1+1,,,10,3,10,,",
      'M-1,"Moss, ""soft""",,,2.5,10,10,,',
      "",
    ]);

    await send([{ ...fern, name: "'=1+1", sku: "X-2" }]).expect(201);
    const copy = await prisma.products.findUnique({ where: { sku: "X-2" } });
    expect(copy?.name).toBe("=1+1");
  });

  it("writes the sales and purchases of the days asked for", async () => {
    const { productId } = await createProduct({ name: "Fern", sku: "F-1" });
    const sell = async (quantity: number, timestamp: string) => {
      const res = await api
        .post("/sales")
        .send({ productId, quantity, unitPrice: 2.5, note: "Walk-in" })
        .expect(201);
      const { saleId } = await prisma.stockMovements.findUniqueOrThrow({
        where: { movementId: res.body.movement.movementId },
      });
      await prisma.sales.update({
        where: { saleId: saleId! },
        data: { timestamp: new Date(timestamp) },
      });
    };
    await sell(1, "2026-02-28T23:59:59Z");
    await sell(2, "2026-03-01T00:00:00Z");
    await sell(3, "2026-03-02T23:59:59Z");
    await sell(4, "2026-03-03T00:00:00Z");

    const sales = await api
      .get("/exports/sales.csv?from=2026-03-01&to=2026-03-02")
      .expect(200);
    expect(sales.text.replace("\uFEFF", "").split("\r\n")).toEqual([
      "Time (UTC),SKU,Product,Quantity,Unit price,Total,Recorded by,Note",
      "2026-03-01 00:00:00,F-1,Fern,2,2.5,5,Test MANAGER,Walk-in",
      "2026-03-02 23:59:59,F-1,Fern,3,2.5,7.5,Test MANAGER,Walk-in",
      "",
    ]);

    await api
      .post("/purchases")
      .send({ productId, quantity: 5, unitCost: 1 })
      .expect(201);
    const today = new Date().toISOString().slice(0, 10);
    const purchases = await api
      .get(`/exports/purchases.csv?from=${today}&to=${today}`)
      .expect(200);
    expect(purchases.text).toContain(",F-1,Fern,5,1,5,,,Test MANAGER,");
  });

  it("needs a sensible range and a signed-in user", async () => {
    const url = "/exports/sales.csv";
    await api.get(url).expect(400);
    await api.get(`${url}?from=2026-03-02&to=2026-03-01`).expect(400);
    await api.get(`${url}?from=2026-02-30&to=2026-03-01`).expect(400);
    await api.get(`${url}?from=2025-01-01&to=2026-03-01`).expect(400);
    await api.get(`${url}?from=2025-01-01&to=2025-12-31`).expect(200);
    await anonymous.get("/exports/products.csv").expect(401);
  });
});
