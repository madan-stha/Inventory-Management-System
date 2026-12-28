import request from "supertest";
import type { Product } from "@inventory/shared";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";

export const api = request(app);

/** Create a product through the API. */
export async function createProduct(
  fields: Record<string, unknown> = {}
): Promise<Product> {
  const res = await api
    .post("/products")
    .send({ name: "Fern", price: 10, stockQuantity: 10, ...fields })
    .expect(201);
  return res.body;
}

export async function stockOf(productId: string): Promise<number> {
  const product = await prisma.products.findUniqueOrThrow({
    where: { productId },
  });
  return product.stockQuantity;
}

/** Everything a stock change writes, to check that a failed one wrote nothing. */
export async function countRecords() {
  const [sales, purchases, movements] = await Promise.all([
    prisma.sales.count(),
    prisma.purchases.count(),
    prisma.stockMovements.count(),
  ]);
  return { sales, purchases, movements };
}
