import { beforeEach, describe, expect, it } from "vitest";
import type { PurchaseOrder, Supplier } from "@inventory/shared";
import { prisma } from "../src/lib/prisma";
import {
  addUser,
  api,
  countRecords,
  createProduct,
  signIn,
  stockOf,
} from "./helpers";

const createSupplier = async (name = "Prairie Seed Co."): Promise<Supplier> =>
  (await api.post("/suppliers").send({ name }).expect(201)).body;

let supplierId: string;
let fern: string;
let moss: string;
beforeEach(async () => {
  ({ supplierId } = await createSupplier());
  const fields = { supplierId, stockQuantity: 5, reorderLevel: 10 };
  fern = (await createProduct({ name: "Fern", ...fields })).productId;
  moss = (await createProduct({ name: "Moss", ...fields })).productId;
});

const draftBody = () => ({
  supplierId,
  note: "Deliver to the back gate",
  items: [
    { productId: moss, quantity: 20, unitCost: 2.35 },
    { productId: fern, quantity: 10, unitCost: 4 },
  ],
});
const createDraft = async (): Promise<PurchaseOrder> =>
  (await api.post("/purchase-orders").send(draftBody()).expect(201)).body;
const createPlaced = async () => {
  const { orderId } = await createDraft();
  const res = await api.post(`/purchase-orders/${orderId}/place`).expect(200);
  return res.body as PurchaseOrder;
};
const arrived = (fernQuantity: number, mossQuantity: number) => ({
  items: [
    { productId: fern, quantity: fernQuantity },
    { productId: moss, quantity: mossQuantity },
  ],
});

describe("suppliers", () => {
  it("can be added and edited, with unique names", async () => {
    const created = await api
      .post("/suppliers")
      .send({ name: " Greenleaf ", email: "hi@greenleaf.example" })
      .expect(201);
    expect(created.body).toMatchObject({ name: "Greenleaf", phone: null });

    const url = `/suppliers/${created.body.supplierId}`;
    const edited = await api
      .put(url)
      .send({ name: "Greenleaf Growers", phone: "555-0100" })
      .expect(200);
    // An edit replaces everything, so the email is gone.
    expect(edited.body).toMatchObject({ email: null, phone: "555-0100" });

    const taken = await api
      .put(url)
      .send({ name: "Prairie Seed Co." })
      .expect(409);
    expect(taken.body.details.fieldErrors).toHaveProperty("name");
    await api.post("/suppliers").send({ name: "" }).expect(400);
    await api.post("/suppliers").send({ name: "A", email: "no" }).expect(400);
    await api.put("/suppliers/missing").send({ name: "B" }).expect(404);
    await api.get("/suppliers/missing").expect(404);
  });

  it("count their active and low products", async () => {
    await createProduct({ supplierId, stockQuantity: 50 });
    const archived = await createProduct({ supplierId, stockQuantity: 0 });
    await api.delete(`/products/${archived.productId}`).expect(200);
    await createSupplier("Unused");

    const { body } = await api.get("/suppliers").expect(200);
    expect(body).toMatchObject([
      { name: "Prairie Seed Co.", productCount: 3, lowStockCount: 2 },
      { name: "Unused", productCount: 0, lowStockCount: 0 },
    ]);
  });

  it("list products with the last cost and what's on its way", async () => {
    for (const unitCost of [3, 3.75]) {
      await api
        .post("/purchases")
        .send({ productId: fern, quantity: 1, unitCost })
        .expect(201);
    }
    await createDraft(); // drafts don't count as on order
    await createPlaced();

    const { body } = await api.get(`/suppliers/${supplierId}`).expect(200);
    expect(body.products).toMatchObject([
      { name: "Fern", stockQuantity: 7, onOrder: 10, lastCost: 3.75 },
      { name: "Moss", stockQuantity: 5, onOrder: 20, lastCost: null },
    ]);
    const onOrder = await api.get("/purchase-orders/on-order").expect(200);
    expect(onOrder.body).toEqual({ [fern]: 10, [moss]: 20 });
  });
});

describe("drafts", () => {
  it("keep their products in order and add up the total", async () => {
    const order = await createDraft();
    expect(order).toMatchObject({
      status: "DRAFT",
      note: "Deliver to the back gate",
      supplier: { name: "Prairie Seed Co." },
      createdBy: { name: "Test MANAGER" },
      productCount: 2,
      total: 87,
    });
    expect(order.items.map((item) => item.product.name)).toEqual([
      "Moss",
      "Fern",
    ]);
    expect(await stockOf(fern)).toBe(5);
  });

  it("can be replaced until they're ordered", async () => {
    const { orderId } = await createDraft();
    const url = `/purchase-orders/${orderId}`;
    const body = {
      supplierId,
      items: [{ productId: fern, quantity: 1, unitCost: 1 }],
    };
    const edited = await api.put(url).send(body).expect(200);
    expect(edited.body).toMatchObject({ note: null, total: 1 });
    expect(edited.body.items).toHaveLength(1);

    await api.post(`${url}/place`).expect(200);
    const refused = await api.put(url).send(body).expect(409);
    expect(refused.body.message).toMatch(/is ordered, so it can't be edited/);
  });

  it("only take active products of their supplier", async () => {
    const other = await createProduct({ name: "Orchid" });
    const item = { quantity: 1, unitCost: 1 };
    const send = (items: object[], supplier = supplierId) =>
      api.post("/purchase-orders").send({ supplierId: supplier, items });

    const wrong = await send([{ ...item, productId: other.productId }]);
    expect(wrong.status).toBe(400);
    expect(wrong.body.message).toBe(
      "Orchid isn't supplied by Prairie Seed Co."
    );
    await api.delete(`/products/${moss}`).expect(200);
    expect((await send([{ ...item, productId: moss }])).status).toBe(400);
    expect((await send([{ ...item, productId: "missing" }])).status).toBe(400);
    expect((await send([{ ...item, productId: fern }], "none")).status).toBe(
      400
    );
    expect((await send([])).status).toBe(400);
    const twice = { ...item, productId: fern };
    expect((await send([twice, twice])).status).toBe(400);
    expect(await prisma.purchaseOrders.count()).toBe(0);
  });
});

describe("receiving", () => {
  it("adds what arrived to the stock, purchases and history", async () => {
    const { orderId, number } = await createPlaced();
    const res = await api
      .post(`/purchase-orders/${orderId}/receive`)
      .send(arrived(8, 20))
      .expect(200);

    // 8 x 4.00 + 20 x 2.35: what arrived, not what was ordered.
    expect(res.body).toMatchObject({ status: "RECEIVED", total: 79 });
    expect(res.body.items[1]).toMatchObject({
      quantity: 10,
      receivedQuantity: 8,
    });
    expect(await stockOf(fern)).toBe(13);
    expect(await stockOf(moss)).toBe(25);

    const history = await api.get(`/products/${fern}/movements`).expect(200);
    expect(history.body.items[0]).toMatchObject({
      type: "PURCHASE",
      quantityChange: 8,
      stockAfter: 13,
      unitAmount: 4,
      totalAmount: 32,
      purchaseOrder: { orderId, number },
      performedBy: { name: "Test MANAGER" },
    });
    const dashboard = await api.get("/dashboard").expect(200);
    expect(JSON.stringify(dashboard.body)).toContain("79");
  });

  it("records nothing for products that didn't arrive", async () => {
    const { orderId } = await createPlaced();
    const url = `/purchase-orders/${orderId}/receive`;
    await api.post(url).send(arrived(0, 0)).expect(400);
    await api.post(url).send(arrived(0, 20)).expect(200);
    expect(await stockOf(fern)).toBe(5);
    expect(await prisma.purchases.count()).toBe(1);
  });

  it("needs every product in the order, and changes nothing without", async () => {
    const { orderId } = await createPlaced();
    const before = await countRecords();
    const url = `/purchase-orders/${orderId}`;
    await api
      .post(`${url}/receive`)
      .send({ items: [{ productId: fern, quantity: 1 }] })
      .expect(400);
    expect((await api.get(url)).body.status).toBe("ORDERED");
    expect(await countRecords()).toEqual(before);
  });

  it("changes nothing if one of the products is archived", async () => {
    const { orderId } = await createPlaced();
    await api.delete(`/products/${moss}`).expect(200);
    const before = await countRecords();
    const url = `/purchase-orders/${orderId}`;
    const res = await api
      .post(`${url}/receive`)
      .send(arrived(10, 20))
      .expect(409);
    expect(res.body.message).toBe("Moss is archived. Restore it first.");
    expect(await stockOf(fern)).toBe(5);
    expect(await countRecords()).toEqual(before);
    expect((await api.get(url)).body.status).toBe("ORDERED");
  });

  it("happens once, even when sent several times together", async () => {
    const { orderId } = await createPlaced();
    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        api.post(`/purchase-orders/${orderId}/receive`).send(arrived(10, 20))
      )
    );
    expect(results.map((res) => res.status).sort()).toEqual([
      200, 409, 409, 409, 409,
    ]);
    expect(await stockOf(fern)).toBe(15);
    expect(await prisma.purchases.count()).toBe(2);
  });

  it("keeps the stock right when two orders and sales overlap", async () => {
    const orders = [await createPlaced(), await createPlaced()];
    const results = await Promise.all([
      ...orders.map(({ orderId }) =>
        api.post(`/purchase-orders/${orderId}/receive`).send(arrived(10, 20))
      ),
      ...Array.from({ length: 4 }, () =>
        api.post("/sales").send({ productId: moss, quantity: 1 })
      ),
    ]);
    expect(results.every((res) => res.status < 300)).toBe(true);
    expect(await stockOf(fern)).toBe(25);
    expect(await stockOf(moss)).toBe(41);
  });
});

describe("the order of steps", () => {
  it("is draft, ordered, received", async () => {
    const { orderId } = await createDraft();
    const url = `/purchase-orders/${orderId}`;
    await api.post(`${url}/receive`).send(arrived(1, 1)).expect(409);
    await api.post(`${url}/place`).expect(200);
    await api.post(`${url}/place`).expect(409);
    await api.post(`${url}/receive`).send(arrived(1, 1)).expect(200);
    await api.post(`${url}/cancel`).expect(409);
    await api.post("/purchase-orders/missing/place").expect(404);
    await api.get("/purchase-orders/missing").expect(404);
  });

  it("lets drafts and placed orders be cancelled", async () => {
    for (const { orderId } of [await createDraft(), await createPlaced()]) {
      const url = `/purchase-orders/${orderId}`;
      const res = await api.post(`${url}/cancel`).expect(200);
      expect(res.body.status).toBe("CANCELLED");
      await api.post(`${url}/place`).expect(409);
      await api.post(`${url}/receive`).send(arrived(1, 1)).expect(409);
    }
    expect((await api.get("/purchase-orders/on-order")).body).toEqual({});
  });

  it("can't place an order with an archived product", async () => {
    const { orderId } = await createDraft();
    await api.delete(`/products/${moss}`).expect(200);
    await api.post(`/purchase-orders/${orderId}/place`).expect(409);
    const order = await api.get(`/purchase-orders/${orderId}`);
    expect(order.body).toMatchObject({ status: "DRAFT", orderedAt: null });
  });
});

describe("the list of orders", () => {
  it("is newest first, filtered and paginated", async () => {
    const draft = await createDraft();
    const placed = await createPlaced();
    const all = await api.get("/purchase-orders?pageSize=1").expect(200);
    expect(all.body).toMatchObject({ total: 2, totalPages: 2 });
    expect(all.body.items[0]).toMatchObject({
      orderId: placed.orderId,
      total: 87,
      productCount: 2,
    });
    const drafts = await api.get("/purchase-orders?status=DRAFT").expect(200);
    expect(drafts.body.items).toMatchObject([{ orderId: draft.orderId }]);
    const none = await api.get("/purchase-orders?supplierId=x").expect(200);
    expect(none.body.total).toBe(0);
    await api.get("/purchase-orders?status=LOST").expect(400);
  });
});

describe("roles", () => {
  it("let staff receive orders, but not create or change them", async () => {
    const { orderId } = await createPlaced();
    const staff = await signIn((await addUser("STAFF")).email);
    const url = `/purchase-orders/${orderId}`;

    await staff.get(url).expect(200);
    await staff.get("/suppliers").expect(200);
    await staff.post("/suppliers").send({ name: "New" }).expect(403);
    await staff
      .put(`/suppliers/${supplierId}`)
      .send({ name: "New" })
      .expect(403);
    await staff.post("/purchase-orders").send(draftBody()).expect(403);
    await staff.put(url).send(draftBody()).expect(403);
    await staff.post(`${url}/place`).expect(403);
    await staff.post(`${url}/cancel`).expect(403);

    await staff.post(`${url}/receive`).send(arrived(10, 20)).expect(200);
    const history = await staff.get(`/products/${fern}/movements`);
    expect(history.body.items[0].performedBy.name).toBe("Test STAFF");
  });
});
