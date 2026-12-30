type Cell = string | number | Date | null | undefined;

// Spreadsheets run text that starts like this as a formula, so a product
// named "=HYPERLINK(...)" could do harm in someone's Excel. A leading
// apostrophe makes it plain text; importing takes it off again.
const FORMULA_START = /^[=+\-@\t\r]/;

const toText = (cell: Cell) => {
  if (cell == null) return "";
  if (cell instanceof Date) {
    return cell.toISOString().slice(0, 19).replace("T", " ");
  }
  if (typeof cell === "number") return String(cell);
  return FORMULA_START.test(cell) ? `'${cell}` : cell;
};

const quote = (text: string) =>
  /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;

/** A CSV file that Excel opens correctly, including accented letters. */
export const toCsv = (header: string[], rows: Cell[][]) =>
  // The byte order mark tells Excel the file is UTF-8.
  "\uFEFF" +
  [header, ...rows]
    .map((row) => row.map((cell) => quote(toText(cell))).join(",") + "\r\n")
    .join("");

/** Undo the apostrophe added above. */
export const fromCsvText = (text: string) =>
  text.trim().replace(/^'(?=[=+\-@])/, "");
