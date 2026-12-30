import { PrismaClient } from "@prisma/client";
import { LOAD_TIMEOUT_MS, loadSampleData } from "./sampleData/load";

// Loads the sample data: `npm run seed`, or the Docker entrypoint.
const prisma = new PrismaClient();

async function main() {
  // --if-empty: used by the Docker entrypoint so restarts never wipe data.
  if (process.argv.includes("--if-empty")) {
    const existing = await prisma.products.count();
    if (existing > 0) {
      console.info(`Database already has ${existing} products; skipping seed.`);
      return;
    }
  }

  const loaded = await prisma.$transaction(loadSampleData, {
    timeout: LOAD_TIMEOUT_MS,
  });
  console.info("Loaded the sample data:", loaded);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
