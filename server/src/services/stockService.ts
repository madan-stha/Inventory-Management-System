import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import type {
  MovementQuery,
  RecordPurchaseInput,
  RecordSaleInput,
  StockAdjustmentInput,
  StockMovement,
} from "@inventory/shared";
import { prisma } from "../lib/prisma";
import { HttpError } from "../lib/httpError";

type Tx = Prisma.TransactionClient;

// Largest value a DECIMAL(12,2) column can hold.
const MAX_TOTAL = new Prisma.Decimal("9999999999.99");

export function lineTotal(
  unit: Prisma.Decimal,
  quantity: number,
  label: string
) {
  const total = unit.mul(quantity);
  if (total.gt(MAX_TOTAL)) {
    throw new HttpError(400, `${label} is too large`, {
      fieldErrors: { quantity: [`${label} cannot exceed 9,999,999,999.99`] },
    });
  }
  return total;
}

/**
 * Add `change` (signed) to a product's stock inside a transaction.
 *
 * For a decrease, the UPDATE only matches while enough stock remains
 * (`stockQuantity >= -change`). Postgres row-locks the product for the rest
 * of the transaction, so concurrent sales are serialised and stock can never
 * go below zero, even under races. A CHECK constraint backs this up.
 */
async function applyStockChange(tx: Tx, productId: string, change: number) {
  try {
    return await tx.products.update({
      // Archived products can't take new stock movements.
      where:
        change < 0
          ? { productId, deletedAt: null, stockQuantity: { gte: -change } }
          : { productId, deletedAt: null },
      data: { stockQuantity: { increment: change } },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      // No row matched: the product doesn't exist, is archived, or stock is
      // too low.
      const product = await tx.products.findUnique({
        where: { productId },
        select: { stockQuantity: true, deletedAt: true },
      });
      if (!product) throw new HttpError(404, "Product not found");
      if (product.deletedAt) {
        throw new HttpError(409, "This product is archived. Restore it first.");
      }
      throw new HttpError(
        409,
        `Insufficient stock: ${product.stockQuantity} available, ${-change} requested`,
        { available: product.stockQuantity, requested: -change }
      );
    }
    throw error;
  }
}

const movementInclude = {
  sale: { select: { unitPrice: true, totalAmount: true } },
  purchase: {
    select: {
      unitCost: true,
      totalCost: true,
      order: { select: { orderId: true, number: true } },
    },
  },
  user: { select: { userId: true, name: true } },
} satisfies Prisma.StockMovementsInclude;

type MovementRow = Prisma.StockMovementsGetPayload<{
  include: typeof movementInclude;
}>;

/** Flatten a movement and its linked sale/purchase into the API shape. */
export const toMovementDto = (row: MovementRow): StockMovement => ({
  movementId: row.movementId,
  productId: row.productId,
  type: row.type,
  quantityChange: row.quantityChange,
  stockAfter: row.stockAfter,
  reason: row.reason as StockMovement["reason"],
  note: row.note,
  performedBy: row.user,
  purchaseOrder: row.purchase?.order ?? null,
  createdAt: row.createdAt.toISOString(),
  unitAmount: row.sale
    ? row.sale.unitPrice.toNumber()
    : row.purchase
      ? row.purchase.unitCost.toNumber()
      : null,
  totalAmount: row.sale
    ? row.sale.totalAmount.toNumber()
    : row.purchase
      ? row.purchase.totalCost.toNumber()
      : null,
});

export async function recordSale(input: RecordSaleInput, performedBy: string) {
  return prisma.$transaction(async (tx) => {
    const product = await applyStockChange(
      tx,
      input.productId,
      -input.quantity
    );
    const unitPrice = new Prisma.Decimal(input.unitPrice ?? product.price);
    const sale = await tx.sales.create({
      data: {
        saleId: randomUUID(),
        productId: input.productId,
        timestamp: new Date(),
        quantity: input.quantity,
        unitPrice,
        totalAmount: lineTotal(unitPrice, input.quantity, "Sale total"),
      },
    });
    const movement = await tx.stockMovements.create({
      data: {
        productId: input.productId,
        type: "SALE",
        quantityChange: -input.quantity,
        stockAfter: product.stockQuantity,
        note: input.note,
        performedBy,
        saleId: sale.saleId,
      },
      include: movementInclude,
    });
    return { product, movement: toMovementDto(movement) };
  });
}

/** Add stock and record its purchase, inside the caller's transaction. */
export async function addPurchase(
  tx: Tx,
  input: RecordPurchaseInput,
  performedBy: string,
  orderId?: string
) {
  const product = await applyStockChange(tx, input.productId, input.quantity);
  const unitCost = new Prisma.Decimal(input.unitCost);
  const purchase = await tx.purchases.create({
    data: {
      purchaseId: randomUUID(),
      productId: input.productId,
      timestamp: new Date(),
      quantity: input.quantity,
      unitCost,
      totalCost: lineTotal(unitCost, input.quantity, "Purchase total"),
      orderId,
    },
  });
  const movement = await tx.stockMovements.create({
    data: {
      productId: input.productId,
      type: "PURCHASE",
      quantityChange: input.quantity,
      stockAfter: product.stockQuantity,
      note: input.note,
      performedBy,
      purchaseId: purchase.purchaseId,
    },
    include: movementInclude,
  });
  return { product, movement: toMovementDto(movement) };
}

export const recordPurchase = (
  input: RecordPurchaseInput,
  performedBy: string
) => prisma.$transaction((tx) => addPurchase(tx, input, performedBy));

export async function adjustStock(
  input: StockAdjustmentInput,
  performedBy: string
) {
  return prisma.$transaction(async (tx) => {
    const product = await applyStockChange(
      tx,
      input.productId,
      input.quantityChange
    );
    const movement = await tx.stockMovements.create({
      data: {
        productId: input.productId,
        type: "ADJUSTMENT",
        quantityChange: input.quantityChange,
        stockAfter: product.stockQuantity,
        reason: input.reason,
        note: input.note,
        performedBy,
      },
      include: movementInclude,
    });
    return { product, movement: toMovementDto(movement) };
  });
}

export async function listMovements(
  productId: string,
  { page, pageSize, type }: MovementQuery
) {
  const product = await prisma.products.findUnique({
    where: { productId },
    select: { productId: true },
  });
  if (!product) throw new HttpError(404, "Product not found");

  const where = { productId, type };
  const [rows, total] = await prisma.$transaction([
    prisma.stockMovements.findMany({
      where,
      include: movementInclude,
      orderBy: [{ createdAt: "desc" }, { movementId: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.stockMovements.count({ where }),
  ]);
  return {
    items: rows.map(toMovementDto),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
