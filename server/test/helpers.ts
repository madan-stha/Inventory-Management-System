import { randomUUID } from "crypto";
import request from "supertest";
import { beforeEach } from "vitest";
import type { Product, Role } from "@inventory/shared";
import { app } from "../src/app";
import { hashPassword } from "../src/lib/password";
import { prisma } from "../src/lib/prisma";

/** Requests without a session. */
export const anonymous = request(app);

export const PASSWORD = "correct horse battery";
// Hashing is slow on purpose, so do it once.
const passwordHash = hashPassword(PASSWORD);

/** Add an account that can sign in. */
export async function addUser(role: Role, fields: { email?: string } = {}) {
  const userId = randomUUID();
  return prisma.users.create({
    data: {
      userId,
      name: `Test ${role}`,
      email: fields.email ?? `${userId}@example.com`,
      role,
      passwordHash: await passwordHash,
    },
  });
}

/** Sign in and return a client that sends the session cookie. */
export async function signIn(email: string, password = PASSWORD) {
  const client = request.agent(app);
  await client.post("/auth/login").send({ email, password }).expect(200);
  return client;
}

/** A signed-in manager, new for every test. */
export let api: Awaited<ReturnType<typeof signIn>>;
beforeEach(async () => {
  api = await signIn((await addUser("MANAGER")).email);
});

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
