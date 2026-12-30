// The API on a test database that starts empty, or with the demo's sample data
// if DEMO_MODE is on, for the browser tests.
import { migrateTestDatabase, testDatabaseUrl } from "./database";

async function main() {
  const databaseUrl = testDatabaseUrl();
  migrateTestDatabase(databaseUrl);
  process.env.DATABASE_URL = databaseUrl;

  const { prisma } = await import("../src/lib/prisma");
  const { clearDatabase } = await import("./database");
  await clearDatabase(prisma);
  // Now rather than on start, so it can't replace what the first test adds.
  const { refreshDemoData } = await import("../src/services/demoService");
  await refreshDemoData();
  await import("../src/index");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
