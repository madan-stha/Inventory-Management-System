import Papa from "papaparse";
import {
  importColumns,
  MAX_IMPORT_ROWS,
  type ImportColumn,
  type ImportRow,
} from "@inventory/shared";

const MAX_BYTES = 3_000_000;

/** Other names people give the columns, without spaces or punctuation. */
const aliases: Record<string, ImportColumn> = {
  product: "name",
  productname: "name",
  unitprice: "price",
  stockquantity: "stockQuantity",
  openingstock: "stockQuantity",
  quantity: "stockQuantity",
  reorderat: "reorderLevel",
  image: "imageUrl",
};
for (const { key, label } of importColumns) {
  aliases[label.toLowerCase().replace(/[^a-z]/g, "")] = key;
}

export type ProductFile = {
  rows: ImportRow[];
  /** Where each row is in the spreadsheet; the header is usually row 1. */
  rowNumbers: number[];
  ignoredColumns: string[];
};

/** Excel saves CSV files as UTF-8 or, in older formats, as Windows-1252. */
const decode = (bytes: ArrayBuffer) => {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
};

/** Read a CSV file of products. Throws an Error with a message for the user. */
export const readProductFile = async (file: File): Promise<ProductFile> => {
  if (file.size > MAX_BYTES) throw new Error("This file is larger than 3 MB.");
  const bytes = await file.arrayBuffer();
  // .xlsx files are zip archives, which start with "PK".
  const [first, second] = new Uint8Array(bytes);
  if (first === 0x50 && second === 0x4b) {
    throw new Error(
      "This is an Excel workbook. In Excel, save it as CSV and choose that file."
    );
  }

  // Finds out by itself whether commas, semicolons or tabs separate the cells.
  const { data, errors } = Papa.parse<string[]>(decode(bytes));
  if (errors.some(({ type }) => type === "Quotes")) {
    throw new Error(
      "A quotation mark in this file is never closed. Save it as CSV again."
    );
  }

  const isBlank = (cells: string[]) => cells.every((cell) => !cell.trim());
  const headerIndex = data.findIndex((cells) => !isBlank(cells));
  if (headerIndex === -1) throw new Error("This file is empty.");

  const columns = new Map<ImportColumn, number>();
  const ignoredColumns: string[] = [];
  data[headerIndex].forEach((header, index) => {
    const key = aliases[header.toLowerCase().replace(/[^a-z]/g, "")];
    if (key && !columns.has(key)) columns.set(key, index);
    else if (header.trim()) ignoredColumns.push(header.trim());
  });
  const missing = importColumns
    .filter(({ key, required }) => required && !columns.has(key))
    .map(({ label }) => label);
  if (missing.length > 0) {
    throw new Error(
      `The first row has to name the columns. Missing: ${missing.join(", ")}.`
    );
  }

  const rows: ImportRow[] = [];
  const rowNumbers: number[] = [];
  data.forEach((cells, index) => {
    if (index <= headerIndex || isBlank(cells)) return;
    rows.push(
      Object.fromEntries(
        [...columns].map(([key, column]) => [key, cells[column] ?? ""])
      )
    );
    rowNumbers.push(index + 1);
  });
  if (rows.length === 0) throw new Error("This file has no products.");
  if (rows.length > MAX_IMPORT_ROWS) {
    throw new Error(
      `This file has ${rows.length.toLocaleString()} products. Split it into files of at most ${MAX_IMPORT_ROWS.toLocaleString()}.`
    );
  }
  return { rows, rowNumbers, ignoredColumns };
};
