import { randomUUID } from "crypto";
import {
  createProductSchema,
  importColumns,
  parseCsvNumber,
  type CreateProductInput,
  type ImportProductsInput,
  type ImportResult,
  type ImportRow,
} from "@inventory/shared";
import { fromCsvText } from "../lib/csv";
import { prisma } from "../lib/prisma";
import { generateSku } from "../lib/sku";

const labels = new Map<string, string>(
  importColumns.map(({ key, label }) => [key, label])
);

const text = (cell: string | undefined) => fromCsvText(cell ?? "") || undefined;
const number = (cell: string | undefined) => {
  const value = text(cell);
  return value === undefined ? undefined : parseCsvNumber(value);
};
const orNull = (value: number | undefined) =>
  value === undefined || Number.isNaN(value) ? null : value;

type CheckedRow = {
  errors: string[];
  price: number | null;
  stockQuantity: number | null;
  product: CreateProductInput | null;
};

function checkRow(row: ImportRow, supplierIds: Map<string, string>) {
  const values = {
    sku: text(row.sku),
    name: text(row.name),
    category: text(row.category),
    price: number(row.price),
    stockQuantity: number(row.stockQuantity),
    reorderLevel: number(row.reorderLevel),
    rating: number(row.rating),
    imageUrl: text(row.imageUrl),
  };
  const errors: string[] = [];
  const supplier = text(row.supplier);
  const supplierId = supplier && supplierIds.get(supplier.toLowerCase());
  if (supplier && !supplierId) {
    errors.push(`There's no supplier called "${supplier}"`);
  }

  const parsed = createProductSchema.safeParse({ ...values, supplierId });
  if (!parsed.success) {
    for (const { path, message } of parsed.error.issues) {
      const key = String(path[0]);
      const isMissing = values[key as keyof typeof values] === undefined;
      errors.push(isMissing ? `${labels.get(key)} is missing` : message);
    }
  }
  return {
    errors,
    price: orNull(values.price),
    stockQuantity: orNull(values.stockQuantity),
    product: parsed.success ? parsed.data : null,
  } satisfies CheckedRow;
}

/**
 * Check every row and, unless it's a dry run, add them all. One bad row means
 * nothing is added, so a corrected file can simply be sent again.
 */
export async function importProducts(
  { rows, dryRun }: ImportProductsInput,
  performedBy: string
): Promise<ImportResult> {
  const suppliers = await prisma.suppliers.findMany();
  const supplierIds = new Map(
    suppliers.map((s) => [s.name.toLowerCase(), s.supplierId])
  );
  const checked: CheckedRow[] = rows.map((row) => checkRow(row, supplierIds));

  // SKUs already in the database (archived products keep theirs) or used
  // twice in the file.
  const skus = checked.flatMap(({ product }) => product?.sku ?? []);
  const taken = new Set(
    (
      await prisma.products.findMany({
        where: { sku: { in: skus } },
        select: { sku: true },
      })
    ).map(({ sku }) => sku)
  );
  const seen = new Set<string>();
  for (const { product, errors } of checked) {
    if (!product?.sku) continue;
    if (taken.has(product.sku)) {
      errors.push(`A product with SKU ${product.sku} already exists`);
    } else if (seen.has(product.sku)) {
      errors.push(`SKU ${product.sku} is in the file more than once`);
    }
    seen.add(product.sku);
  }

  const result = checked.map(({ product: _product, ...row }) => row);
  if (dryRun || checked.some(({ errors }) => errors.length > 0)) {
    return { created: 0, rows: result };
  }

  const products = checked.map(({ product }) => ({
    ...product!,
    productId: randomUUID(),
    sku: product!.sku ?? generateSku(),
  }));
  await prisma.$transaction([
    prisma.products.createMany({ data: products }),
    // Opening stock goes in the history like any other change.
    prisma.stockMovements.createMany({
      data: products
        .filter(({ stockQuantity }) => stockQuantity > 0)
        .map(({ productId, stockQuantity }) => ({
          productId,
          type: "ADJUSTMENT" as const,
          reason: "OPENING_STOCK",
          quantityChange: stockQuantity,
          stockAfter: stockQuantity,
          performedBy,
        })),
    }),
  ]);
  return { created: products.length, rows: result };
}
