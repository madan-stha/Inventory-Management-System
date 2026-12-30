import {
  formatOrderNumber,
  importColumns,
  type ExportQuery,
} from "@inventory/shared";
import { toCsv } from "../lib/csv";
import { prisma } from "../lib/prisma";

/** Active products, in the same columns that importing reads. */
export async function exportProducts() {
  const products = await prisma.products.findMany({
    where: { deletedAt: null },
    include: { supplier: { select: { name: true } } },
    orderBy: [{ name: "asc" }, { productId: "asc" }],
  });
  return toCsv(
    importColumns.map(({ label }) => label),
    products.map((product) =>
      importColumns.map(({ key }) =>
        key === "supplier"
          ? product.supplier?.name
          : key === "price"
            ? product.price.toNumber()
            : product[key]
      )
    )
  );
}

/** From the start of the first day up to the end of the last, in UTC. */
const inRange = ({ from, to }: ExportQuery) => {
  const end = new Date(to);
  end.setUTCDate(end.getUTCDate() + 1);
  return { gte: new Date(from), lt: end };
};

const movementSelect = {
  select: { note: true, user: { select: { name: true } } },
} as const;

export async function exportSales(range: ExportQuery) {
  const sales = await prisma.sales.findMany({
    where: { timestamp: inRange(range) },
    include: {
      product: { select: { sku: true, name: true } },
      movement: movementSelect,
    },
    orderBy: [{ timestamp: "asc" }, { saleId: "asc" }],
  });
  return toCsv(
    [
      "Time (UTC)",
      "SKU",
      "Product",
      "Quantity",
      "Unit price",
      "Total",
      "Recorded by",
      "Note",
    ],
    sales.map((sale) => [
      sale.timestamp,
      sale.product.sku,
      sale.product.name,
      sale.quantity,
      sale.unitPrice.toNumber(),
      sale.totalAmount.toNumber(),
      sale.movement?.user?.name,
      sale.movement?.note,
    ])
  );
}

export async function exportPurchases(range: ExportQuery) {
  const purchases = await prisma.purchases.findMany({
    where: { timestamp: inRange(range) },
    include: {
      product: { select: { sku: true, name: true } },
      order: {
        select: { number: true, supplier: { select: { name: true } } },
      },
      movement: movementSelect,
    },
    orderBy: [{ timestamp: "asc" }, { purchaseId: "asc" }],
  });
  return toCsv(
    [
      "Time (UTC)",
      "SKU",
      "Product",
      "Quantity",
      "Unit cost",
      "Total",
      "Purchase order",
      "Supplier",
      "Recorded by",
      "Note",
    ],
    purchases.map((purchase) => [
      purchase.timestamp,
      purchase.product.sku,
      purchase.product.name,
      purchase.quantity,
      purchase.unitCost.toNumber(),
      purchase.totalCost.toNumber(),
      purchase.order && formatOrderNumber(purchase.order.number),
      purchase.order?.supplier.name,
      purchase.movement?.user?.name,
      purchase.movement?.note,
    ])
  );
}
