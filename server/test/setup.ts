import { afterAll, beforeEach, inject } from "vitest";

// Before anything imports the Prisma client.
process.env.DATABASE_URL = inject("databaseUrl");

const { prisma } = await import("../src/lib/prisma");
const { clearDatabase } = await import("./database");

beforeEach(() => clearDatabase(prisma));
afterAll(() => prisma.$disconnect());
