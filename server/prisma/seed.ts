import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const prisma = new PrismaClient();

// The subset of a Prisma model delegate this script uses. Models are looked up
// by name from the seed file names, so they can't be typed individually.
type ModelDelegate = {
  deleteMany: (args?: object) => Promise<unknown>;
  create: (args: { data: unknown }) => Promise<unknown>;
};

const getModel = (name: string): ModelDelegate | undefined =>
  (prisma as unknown as Record<string, ModelDelegate | undefined>)[name];

async function deleteAllData(orderedFileNames: string[]) {
  const modelNames = orderedFileNames.map((fileName) => {
    const modelName = path.basename(fileName, path.extname(fileName));
    return modelName.charAt(0).toUpperCase() + modelName.slice(1);
  });

  for (const modelName of modelNames) {
    const model = getModel(modelName);
    if (model) {
      await model.deleteMany({});
      console.info(`Cleared data from ${modelName}`);
    } else {
      console.error(
        `Model ${modelName} not found. Please ensure the model name is correctly specified.`
      );
    }
  }
}

async function main() {
  const dataDirectory = path.join(__dirname, "seedData");

  const orderedFileNames = [
    "products.json",
    "expenseSummary.json",
    "sales.json",
    "salesSummary.json",
    "purchases.json",
    "purchaseSummary.json",
    "users.json",
    "expenses.json",
    "expenseByCategory.json",
  ];

  // --if-empty: used by the Docker entrypoint so restarts never wipe data.
  if (process.argv.includes("--if-empty")) {
    const existing = await prisma.products.count();
    if (existing > 0) {
      console.info(`Database already has ${existing} products; skipping seed.`);
      return;
    }
  }

  // Delete children before parents (reverse of insert order) so foreign keys
  // such as Sales.productId -> Products don't block the delete. Stock
  // movements have no seed file but reference products, sales and purchases.
  await prisma.stockMovements.deleteMany({});
  await deleteAllData([...orderedFileNames].reverse());

  for (const fileName of orderedFileNames) {
    const filePath = path.join(dataDirectory, fileName);
    const jsonData = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    const modelName = path.basename(fileName, path.extname(fileName));
    const model = getModel(modelName);

    if (!model) {
      console.error(`No Prisma model matches the file name: ${fileName}`);
      continue;
    }

    for (const data of jsonData) {
      await model.create({
        data,
      });
    }

    console.info(`Seeded ${modelName} with data from ${fileName}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
