import type {
  SaveSupplierInput,
  Supplier,
  SupplierDetail,
  SupplierSummary,
} from "@inventory/shared";
import { HttpError } from "../lib/httpError";
import { prisma } from "../lib/prisma";

export async function listSuppliers(): Promise<SupplierSummary[]> {
  const [suppliers, products, lowStock] = await prisma.$transaction([
    prisma.suppliers.findMany({ orderBy: { name: "asc" } }),
    prisma.products.groupBy({
      by: ["supplierId"],
      where: { deletedAt: null, supplierId: { not: null } },
      orderBy: { supplierId: "asc" },
      _count: { _all: true },
    }),
    prisma.products.groupBy({
      by: ["supplierId"],
      where: {
        deletedAt: null,
        supplierId: { not: null },
        // Compares two columns of the same row.
        stockQuantity: { lte: prisma.products.fields.reorderLevel },
      },
      orderBy: { supplierId: "asc" },
      _count: { _all: true },
    }),
  ]);
  const toCounts = (rows: unknown) =>
    new Map(
      (rows as { supplierId: string; _count: { _all: number } }[]).map(
        (row) => [row.supplierId, row._count._all]
      )
    );
  const productCounts = toCounts(products);
  const lowStockCounts = toCounts(lowStock);
  return suppliers.map((supplier) => ({
    ...supplier,
    productCount: productCounts.get(supplier.supplierId) ?? 0,
    lowStockCount: lowStockCounts.get(supplier.supplierId) ?? 0,
  }));
}

/** A supplier with its products and what's needed to reorder them. */
export async function getSupplier(supplierId: string): Promise<SupplierDetail> {
  const supplier = await prisma.suppliers.findUnique({
    where: { supplierId },
    include: {
      products: {
        where: { deletedAt: null },
        orderBy: [{ name: "asc" }, { productId: "asc" }],
        select: {
          productId: true,
          sku: true,
          name: true,
          imageUrl: true,
          stockQuantity: true,
          reorderLevel: true,
          purchases: {
            orderBy: { timestamp: "desc" },
            take: 1,
            select: { unitCost: true },
          },
        },
      },
    },
  });
  if (!supplier) throw new HttpError(404, "Supplier not found");

  const onOrder = await getOnOrder(supplier.products.map((p) => p.productId));
  return {
    ...supplier,
    products: supplier.products.map(({ purchases, ...product }) => ({
      ...product,
      onOrder: onOrder[product.productId] ?? 0,
      lastCost: purchases[0]?.unitCost.toNumber() ?? null,
    })),
  };
}

/** Units on their way for each product that has any. */
export async function getOnOrder(
  productIds?: string[]
): Promise<Record<string, number>> {
  const rows = await prisma.purchaseOrderItems.groupBy({
    by: ["productId"],
    where: {
      order: { status: "ORDERED" },
      ...(productIds && { productId: { in: productIds } }),
    },
    _sum: { quantity: true },
  });
  return Object.fromEntries(
    rows.map((row) => [row.productId, row._sum.quantity ?? 0])
  );
}

export const createSupplier = (data: SaveSupplierInput): Promise<Supplier> =>
  prisma.suppliers.create({ data });

export const updateSupplier = (
  supplierId: string,
  data: SaveSupplierInput
): Promise<Supplier> =>
  prisma.suppliers.update({ where: { supplierId }, data });
