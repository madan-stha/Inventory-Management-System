// The API on an empty test database, for the browser tests.
import { migrateTestDatabase, testDatabaseUrl } from "./database";

async function main() {
  const databaseUrl = testDatabaseUrl();
  migrateTestDatabase(databaseUrl);
  process.env.DATABASE_URL = databaseUrl;

  const { prisma } = await import("../src/lib/prisma");
  const { clearDatabase } = await import("./database");
  await clearDatabase(prisma);
  await import("../src/index");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
