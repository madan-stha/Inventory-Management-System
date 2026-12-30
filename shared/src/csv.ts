import { z } from "zod";

// IMPORTING PRODUCTS

/** The columns of a product file, in the order they're exported. */
export const importColumns = [
  { key: "sku", label: "SKU", required: false },
  { key: "name", label: "Name", required: true },
  { key: "category", label: "Category", required: false },
  { key: "supplier", label: "Supplier", required: false },
  { key: "price", label: "Price", required: true },
  { key: "stockQuantity", label: "Stock", required: true },
  { key: "reorderLevel", label: "Reorder level", required: false },
  { key: "rating", label: "Rating", required: false },
  { key: "imageUrl", label: "Image URL", required: false },
] as const;
export type ImportColumn = (typeof importColumns)[number]["key"];

export const MAX_IMPORT_ROWS = 1000;

// Cells arrive as the text in the file. The server turns them into products,
// so the preview and the import can't disagree.
const cell = z.string().max(3000, "This cell is too long").optional();

export const importProductsSchema = z.object({
  /** True: only check the rows and say what would be added. */
  dryRun: z.boolean({ error: "dryRun must be true or false" }),
  rows: z
    .array(
      z.object({
        sku: cell,
        name: cell,
        category: cell,
        supplier: cell,
        price: cell,
        stockQuantity: cell,
        reorderLevel: cell,
        rating: cell,
        imageUrl: cell,
      } satisfies Record<ImportColumn, typeof cell>),
      { error: "rows must be a list" }
    )
    .min(1, "The file has no products")
    .max(
      MAX_IMPORT_ROWS,
      `A file can have at most ${MAX_IMPORT_ROWS.toLocaleString("en-US")} products`
    ),
});
export type ImportProductsInput = z.infer<typeof importProductsSchema>;
export type ImportRow = ImportProductsInput["rows"][number];

export interface ImportedRow {
  /** Empty when the row is fine. */
  errors: string[];
  /** How the numbers were read; null where they couldn't be. */
  price: number | null;
  stockQuantity: number | null;
}

export interface ImportResult {
  /** Products added: every row, or none if any has an error. */
  created: number;
  rows: ImportedRow[];
}

/**
 * Read a number the way spreadsheets write it: "1234.5", "$1,234.50",
 * "1.234,50" or "12,5". NaN if it isn't one. Three digits after a single
 * comma or dot are thousands ("1,200" and "1.200"), unless a 0 comes first;
 * the preview shows how each number was read.
 */
export const parseCsvNumber = (text: string): number => {
  const value = text.replace(/[\s$€£]/g, "");
  if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(value)) {
    return Number(value.replace(/\./g, ""));
  }
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  if (/^-?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(value)) {
    return Number(value.replace(/,/g, ""));
  }
  if (/^-?(\d+|\d{1,3}(\.\d{3})+),\d+$/.test(value)) {
    return Number(value.replace(/\./g, "").replace(",", "."));
  }
  return NaN;
};

// EXPORTING

const MAX_EXPORT_DAYS = 366;
const day = (label: string) =>
  z.iso.date({ error: `${label} must be a date like 2026-12-31` });

/** First and last day to include, in UTC. */
export const exportQuerySchema = z
  .object({ from: day("From"), to: day("To") })
  .superRefine(({ from, to }, ctx) => {
    const days = (Date.parse(to) - Date.parse(from)) / 86_400_000;
    const message =
      days < 0
        ? "To can't be before From"
        : days >= MAX_EXPORT_DAYS
          ? `Choose at most ${MAX_EXPORT_DAYS} days`
          : null;
    if (message) ctx.addIssue({ code: "custom", message, path: ["to"] });
  });
export type ExportQuery = z.infer<typeof exportQuerySchema>;
