import { Prisma } from "@prisma/client";
import { DEMO_USER_ID } from "@inventory/shared";
import { generateSampleData, SUPPLIERS } from "./generate";
import catalogue from "./products.json";
import users from "./users.json";

/** Enough for a small server and a database in another place. */
export const LOAD_TIMEOUT_MS = 60_000;

/**
 * Replace all products, sales and other business data with two years of sample
 * history ending today. Accounts that can sign in are kept.
 */
export async function loadSampleData(tx: Prisma.TransactionClient) {
  // Product names, prices and ratings come from the file; stock levels come
  // from the simulated trading.
  const data = generateSampleData(catalogue);

  // Changes made meanwhile wait: they would refer to rows deleted here.
  await tx.$executeRaw`LOCK TABLE "Products", "Suppliers" IN EXCLUSIVE MODE`;
  // Children before parents, so foreign keys don't block the delete.
  await tx.stockMovements.deleteMany();
  await tx.sales.deleteMany();
  await tx.purchases.deleteMany();
  await tx.purchaseOrders.deleteMany(); // and their items
  await tx.expenses.deleteMany();
  await tx.products.deleteMany();
  await tx.suppliers.deleteMany();
  await tx.users.deleteMany({
    where: { passwordHash: null, userId: { not: DEMO_USER_ID } },
  });
  await tx.$executeRaw`ALTER SEQUENCE "PurchaseOrders_number_seq" RESTART`;

  await tx.users.createMany({ data: users, skipDuplicates: true });
  await tx.suppliers.createMany({ data: SUPPLIERS });
  const suppliers = await tx.suppliers.findMany();
  const supplierIds = new Map(suppliers.map((s) => [s.name, s.supplierId]));
  await tx.products.createMany({
    data: data.products.map(({ supplierName, ...product }) => ({
      ...product,
      supplierId: supplierIds.get(supplierName),
    })),
  });
  await tx.purchaseOrders.createMany({
    data: data.orders.map(({ supplierName, items: _items, ...order }) => ({
      ...order,
      supplierId: supplierIds.get(supplierName)!,
    })),
  });
  await tx.purchaseOrderItems.createMany({
    data: data.orders.flatMap(({ orderId, items }) =>
      items.map((item, position) => ({ ...item, orderId, position }))
    ),
  });
  await tx.sales.createMany({ data: data.sales });
  await tx.purchases.createMany({ data: data.purchases });
  await tx.stockMovements.createMany({ data: data.movements });
  await tx.expenses.createMany({ data: data.expenses });

  return {
    users: users.length,
    suppliers: SUPPLIERS.length,
    products: data.products.length,
    orders: data.orders.length,
    sales: data.sales.length,
    purchases: data.purchases.length,
    expenses: data.expenses.length,
    movements: data.movements.length,
  };
}
