import { Prisma } from "@prisma/client";
import {
  formatOrderNumber,
  orderStatusLabels,
  type OrderStatus,
  type Paginated,
  type PurchaseOrder,
  type PurchaseOrderQuery,
  type PurchaseOrderSummary,
  type ReceivePurchaseOrderInput,
  type SavePurchaseOrderInput,
} from "@inventory/shared";
import { HttpError } from "../lib/httpError";
import { prisma } from "../lib/prisma";
import { addPurchase, lineTotal } from "./stockService";

type Tx = Prisma.TransactionClient;

const summaryInclude = {
  supplier: { select: { supplierId: true, name: true } },
  items: { select: { quantity: true, unitCost: true, receivedQuantity: true } },
} satisfies Prisma.PurchaseOrdersInclude;

const orderInclude = {
  supplier: { select: { supplierId: true, name: true } },
  user: { select: { userId: true, name: true } },
  items: {
    orderBy: { position: "asc" },
    include: {
      product: {
        select: { name: true, sku: true, imageUrl: true, deletedAt: true },
      },
    },
  },
} satisfies Prisma.PurchaseOrdersInclude;

type SummaryRow = Prisma.PurchaseOrdersGetPayload<{
  include: typeof summaryInclude;
}>;
type OrderRow = Prisma.PurchaseOrdersGetPayload<{
  include: typeof orderInclude;
}>;

const toSummary = (row: SummaryRow | OrderRow): PurchaseOrderSummary => ({
  orderId: row.orderId,
  number: row.number,
  status: row.status,
  supplier: row.supplier,
  productCount: row.items.length,
  total: row.items
    .reduce(
      (sum, item) =>
        sum.add(item.unitCost.mul(item.receivedQuantity ?? item.quantity)),
      new Prisma.Decimal(0)
    )
    .toNumber(),
  createdAt: row.createdAt.toISOString(),
  orderedAt: row.orderedAt?.toISOString() ?? null,
  receivedAt: row.receivedAt?.toISOString() ?? null,
  cancelledAt: row.cancelledAt?.toISOString() ?? null,
});

const toOrder = (row: OrderRow): PurchaseOrder => ({
  ...toSummary(row),
  note: row.note,
  createdBy: row.user,
  items: row.items.map(({ product: { deletedAt, ...product }, ...item }) => ({
    productId: item.productId,
    product: { ...product, isArchived: deletedAt !== null },
    quantity: item.quantity,
    unitCost: item.unitCost.toNumber(),
    receivedQuantity: item.receivedQuantity,
  })),
});

export async function listOrders({
  page,
  pageSize,
  status,
  supplierId,
}: PurchaseOrderQuery): Promise<Paginated<PurchaseOrderSummary>> {
  const where = { status, supplierId: supplierId || undefined };
  const [rows, total] = await prisma.$transaction([
    prisma.purchaseOrders.findMany({
      where,
      include: summaryInclude,
      orderBy: { number: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.purchaseOrders.count({ where }),
  ]);
  return {
    items: rows.map(toSummary),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

async function findOrder(orderId: string, tx: Tx = prisma) {
  const row = await tx.purchaseOrders.findUnique({
    where: { orderId },
    include: orderInclude,
  });
  if (!row) throw new HttpError(404, "Purchase order not found");
  return row;
}

export const getOrder = async (orderId: string) =>
  toOrder(await findOrder(orderId));

/**
 * Change an order only if it still has one of the statuses in `from`. The
 * update locks its row for the rest of the transaction, so of two requests at
 * the same moment the second one sees the new status and is refused.
 */
async function claimOrder(
  tx: Tx,
  orderId: string,
  from: OrderStatus[],
  data: Prisma.PurchaseOrdersUncheckedUpdateManyInput,
  action: string
) {
  const { count } = await tx.purchaseOrders.updateMany({
    where: { orderId, status: { in: from } },
    data,
  });
  const order = await findOrder(orderId, tx);
  if (count === 0) {
    const status = orderStatusLabels[order.status].toLowerCase();
    throw new HttpError(
      409,
      `${formatOrderNumber(order.number)} is ${status}, so it can't be ${action}`
    );
  }
  return order;
}

/** Check a draft's supplier and products, and turn its items into rows. */
async function toItemRows(
  tx: Tx,
  { supplierId, items }: SavePurchaseOrderInput
) {
  const supplier = await tx.suppliers.findUnique({ where: { supplierId } });
  if (!supplier) {
    throw new HttpError(400, "Supplier not found", {
      fieldErrors: { supplierId: ["Supplier not found"] },
    });
  }
  const products = new Map(
    (
      await tx.products.findMany({
        where: { productId: { in: items.map((item) => item.productId) } },
        select: {
          productId: true,
          name: true,
          supplierId: true,
          deletedAt: true,
        },
      })
    ).map((product) => [product.productId, product])
  );
  return items.map((item, position) => {
    const product = products.get(item.productId);
    const problem = !product
      ? "Product not found"
      : product.deletedAt
        ? `${product.name} is archived`
        : product.supplierId !== supplierId
          ? `${product.name} isn't supplied by ${supplier.name}`
          : null;
    if (problem) {
      throw new HttpError(400, problem, {
        fieldErrors: { [`items.${position}.productId`]: [problem] },
      });
    }
    const unitCost = new Prisma.Decimal(item.unitCost);
    lineTotal(unitCost, item.quantity, "Line total");
    return { ...item, unitCost, position };
  });
}

export async function createOrder(
  input: SavePurchaseOrderInput,
  createdBy: string
) {
  return prisma.$transaction(async (tx) => {
    const items = await toItemRows(tx, input);
    const order = await tx.purchaseOrders.create({
      data: {
        supplierId: input.supplierId,
        note: input.note || null,
        createdBy,
        items: { create: items },
      },
      include: orderInclude,
    });
    return toOrder(order);
  });
}

export async function updateOrder(
  orderId: string,
  input: SavePurchaseOrderInput
) {
  return prisma.$transaction(async (tx) => {
    await claimOrder(
      tx,
      orderId,
      ["DRAFT"],
      { supplierId: input.supplierId, note: input.note || null },
      "edited"
    );
    const items = await toItemRows(tx, input);
    await tx.purchaseOrderItems.deleteMany({ where: { orderId } });
    await tx.purchaseOrderItems.createMany({
      data: items.map((item) => ({ ...item, orderId })),
    });
    return toOrder(await findOrder(orderId, tx));
  });
}

const assertNoneArchived = (items: OrderRow["items"]) => {
  const archived = items.find((item) => item.product.deletedAt);
  if (archived) {
    throw new HttpError(
      409,
      `${archived.product.name} is archived. Restore it first.`
    );
  }
};

export async function placeOrder(orderId: string) {
  return prisma.$transaction(async (tx) => {
    const order = await claimOrder(
      tx,
      orderId,
      ["DRAFT"],
      { status: "ORDERED", orderedAt: new Date() },
      "ordered"
    );
    assertNoneArchived(order.items);
    return toOrder(order);
  });
}

export async function cancelOrder(orderId: string) {
  return prisma.$transaction(async (tx) =>
    toOrder(
      await claimOrder(
        tx,
        orderId,
        ["DRAFT", "ORDERED"],
        { status: "CANCELLED", cancelledAt: new Date() },
        "cancelled"
      )
    )
  );
}

/**
 * Close a placed order with what arrived. The stock, the purchases and the
 * history are written together with the new status, or not at all.
 */
export async function receiveOrder(
  orderId: string,
  input: ReceivePurchaseOrderInput,
  performedBy: string
) {
  return prisma.$transaction(
    async (tx) => {
      const order = await claimOrder(
        tx,
        orderId,
        ["ORDERED"],
        { status: "RECEIVED", receivedAt: new Date() },
        "received"
      );
      const received = new Map(
        input.items.map((item) => [item.productId, item.quantity])
      );
      if (
        received.size !== order.items.length ||
        order.items.some((item) => !received.has(item.productId))
      ) {
        throw new HttpError(
          400,
          "List every product in the order, with 0 for those that didn't arrive"
        );
      }
      const arrived = order.items.filter(
        (item) => received.get(item.productId)! > 0
      );
      assertNoneArchived(arrived);

      await Promise.all(
        order.items.map((item) =>
          tx.purchaseOrderItems.update({
            where: {
              orderId_productId: { orderId, productId: item.productId },
            },
            data: { receivedQuantity: received.get(item.productId)! },
          })
        )
      );
      // Always in the same order, so two deliveries with the same products
      // can't each wait for a row the other one holds.
      arrived.sort((a, b) => (a.productId < b.productId ? -1 : 1));
      for (const item of arrived) {
        await addPurchase(
          tx,
          {
            productId: item.productId,
            quantity: received.get(item.productId)!,
            unitCost: item.unitCost.toNumber(),
          },
          performedBy,
          orderId
        );
      }
      return toOrder(await findOrder(orderId, tx));
    },
    { timeout: 30_000 }
  );
}
