import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DEMO_USER_ID, type PurchaseOrderSummary } from "@inventory/shared";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";
import { addUser, anonymous, api, createProduct, signIn } from "./helpers";

const openDemo = async () => {
  const visitor = request.agent(app);
  await visitor.post("/auth/demo").expect(200);
  return visitor;
};
const fern = { name: "Fern", price: 1, stockQuantity: 1 };

beforeEach(() => {
  process.env.DEMO_MODE = "true";
});
afterEach(() => {
  delete process.env.DEMO_MODE;
});

describe("with the demo turned off", () => {
  beforeEach(() => {
    delete process.env.DEMO_MODE;
  });

  it("lets nobody in and leaves the data alone", async () => {
    await createProduct();
    const options = await anonymous.get("/auth/options").expect(200);
    expect(options.body).toEqual({ demo: false });
    await anonymous.post("/auth/demo").expect(404);
    expect(await prisma.products.count()).toBe(1);
    expect(await prisma.users.count()).toBe(1);
  });
});

describe("opening the demo", () => {
  it("signs in as a manager with sample data", async () => {
    const options = await anonymous.get("/auth/options").expect(200);
    expect(options.body).toEqual({ demo: true });

    const visitor = await openDemo();
    const me = await visitor.get("/auth/me").expect(200);
    expect(me.body).toMatchObject({ userId: DEMO_USER_ID, role: "MANAGER" });
    expect(await prisma.products.count()).toBe(35);
    await visitor.get("/users").expect(403);

    const orders = await visitor.get("/purchase-orders").expect(200);
    const items = orders.body.items as PurchaseOrderSummary[];
    expect(items.map(({ number }) => number)).toEqual([8, 7, 6, 5, 4, 3, 2, 1]);
    expect(new Set(items.map(({ status }) => status))).toEqual(
      new Set(["DRAFT", "ORDERED", "RECEIVED"])
    );
  });

  it("loads stock levels that match their history", async () => {
    await openDemo();
    const wrong = await prisma.$queryRaw`
      SELECT p."sku" FROM "Products" p
      JOIN "StockMovements" m USING ("productId")
      GROUP BY p."productId"
      HAVING SUM(m."quantityChange") <> p."stockQuantity"`;
    expect(wrong).toEqual([]);
  });

  it("resets once a day, and keeps accounts and open sessions", async () => {
    const admin = await addUser("ADMIN");
    const visitor = await openDemo();
    await visitor.post("/products").send(fern).expect(201);

    await openDemo();
    expect(await prisma.products.count()).toBe(36);

    // As if that was yesterday.
    await prisma.demoResets.updateMany({ data: { day: "2026-01-01" } });
    await openDemo();
    expect(await prisma.products.count()).toBe(35);
    expect(await prisma.demoResets.count()).toBe(1);
    await visitor.get("/products").expect(200);
    await signIn(admin.email);
  });

  it("copes with visitors arriving at the same moment", async () => {
    const answers = await Promise.all(
      [1, 2, 3].map(() => request(app).post("/auth/demo"))
    );
    expect(answers.map(({ status }) => status)).toEqual([200, 200, 200]);
    expect(await prisma.products.count()).toBe(35);
  });

  it("ends every visitor's session when it's turned off", async () => {
    const visitor = await openDemo();
    delete process.env.DEMO_MODE;
    await visitor.get("/products").expect(401);
    await api.get("/products").expect(200);
  });
});

describe("what visitors can't do", () => {
  it("has no password to change or sign in with", async () => {
    const visitor = await openDemo();
    await visitor
      .post("/auth/password")
      .send({ currentPassword: "guess", newPassword: "long enough" })
      .expect(400);
    await anonymous
      .post("/auth/login")
      .send({ email: "demo@rootstock.example", password: "guess" })
      .expect(401);
  });

  it("refuses image links, but only for visitors", async () => {
    const visitor = await openDemo();
    const withImage = { ...fern, imageUrl: "https://example.com/a.jpg" };
    await visitor.post("/products").send(withImage).expect(403);
    await visitor
      .post("/products/import")
      .send({ dryRun: true, rows: [{ name: "Fern", ...{ imageUrl: "x" } }] })
      .expect(403);
    await api.post("/products").send(withImage).expect(201);
  });

  it("limits how much visitors can add", async () => {
    const visitor = await openDemo();
    const row = { name: "Fern", price: "1", stockQuantity: "1" };
    const send = (count: number) =>
      visitor.post("/products/import").send({
        dryRun: false,
        rows: Array.from({ length: count }, () => row),
      });
    await send(601).expect(429);
    await send(500).expect(201);
    const res = await send(200).expect(429);
    expect(res.body.message).toMatch(/Try again in \d+ minutes/);
    await visitor.get("/products").expect(200);
    await api.post("/products").send(fern).expect(201);
  });
});
