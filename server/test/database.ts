import { execFileSync } from "child_process";
import path from "path";
import dotenv from "dotenv";
import type { PrismaClient } from "@prisma/client";

const SERVER_DIR = path.resolve(__dirname, "..");

/**
 * The database the tests may wipe: TEST_DATABASE_URL, or the one in
 * server/.env with "_test" added to its name. Anything not named *_test is
 * refused, so a wrong setting can't clear real data.
 */
export function testDatabaseUrl(): string {
  dotenv.config({ path: path.join(SERVER_DIR, ".env"), quiet: true });
  const { TEST_DATABASE_URL, DATABASE_URL } = process.env;
  const source = TEST_DATABASE_URL || DATABASE_URL;
  if (!source) {
    throw new Error("Set TEST_DATABASE_URL, or DATABASE_URL in server/.env");
  }
  const url = new URL(source);
  if (!TEST_DATABASE_URL && !url.pathname.endsWith("_test")) {
    url.pathname += "_test";
  }
  if (!url.pathname.endsWith("_test")) {
    throw new Error("The test database's name must end in _test");
  }
  return url.toString();
}

/** Create the database if needed and bring it up to date. */
export function migrateTestDatabase(databaseUrl: string) {
  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    cwd: SERVER_DIR,
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: ["ignore", "ignore", "inherit"],
  });
}

export async function clearDatabase(prisma: PrismaClient) {
  const [{ name }] = await prisma.$queryRaw<{ name: string }[]>`
    SELECT current_database()::text AS name`;
  if (!name.endsWith("_test")) {
    throw new Error(`Refusing to clear the database "${name}"`);
  }
  // Children first. Much faster than TRUNCATE on tables this small.
  await prisma.$transaction([
    prisma.stockMovements.deleteMany(),
    prisma.sales.deleteMany(),
    prisma.purchases.deleteMany(),
    prisma.purchaseOrders.deleteMany(), // and their items
    prisma.expenses.deleteMany(),
    prisma.products.deleteMany(),
    prisma.suppliers.deleteMany(),
    prisma.users.deleteMany(), // and their sessions
    prisma.demoResets.deleteMany(),
  ]);
}
