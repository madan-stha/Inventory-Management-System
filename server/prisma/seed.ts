import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";
import { generateSampleData, SUPPLIERS, type SeedProduct } from "./sampleData";

const prisma = new PrismaClient();

const readSeedFile = <T>(fileName: string): T =>
  JSON.parse(
    fs.readFileSync(path.join(__dirname, "seedData", fileName), "utf-8")
  ) as T;

async function main() {
  // --if-empty: used by the Docker entrypoint so restarts never wipe data.
  if (process.argv.includes("--if-empty")) {
    const existing = await prisma.products.count();
    if (existing > 0) {
      console.info(`Database already has ${existing} products; skipping seed.`);
      return;
    }
  }

  const users =
    readSeedFile<{ userId: string; name: string; email: string }[]>(
      "users.json"
    );
  // Product names, prices and ratings come from the file; stock levels come
  // from the simulated two years of trading.
  const catalogue = readSeedFile<SeedProduct[]>("products.json");
  const data = generateSampleData(catalogue);

  await prisma.$transaction(
    async (tx) => {
      // Children before parents, so foreign keys don't block the delete.
      await tx.stockMovements.deleteMany();
      await tx.sales.deleteMany();
      await tx.purchases.deleteMany();
      await tx.purchaseOrders.deleteMany(); // and their items
      await tx.expenses.deleteMany();
      await tx.products.deleteMany();
      await tx.suppliers.deleteMany();
      // Accounts that can sign in are kept.
      await tx.users.deleteMany({ where: { passwordHash: null } });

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
      await tx.sales.createMany({ data: data.sales });
      await tx.purchases.createMany({ data: data.purchases });
      await tx.stockMovements.createMany({ data: data.movements });
      await tx.expenses.createMany({ data: data.expenses });
    },
    { timeout: 60_000 }
  );

  console.info(
    `Seeded ${users.length} users, ${data.products.length} products, ` +
      `${SUPPLIERS.length} suppliers, ${data.sales.length} sales, ${data.purchases.length} purchases, ` +
      `${data.expenses.length} expenses and ${data.movements.length} stock movements.`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
