"use client";

import { useState, type ChangeEvent } from "react";
import Link from "next/link";
import { FileUp } from "lucide-react";
import { importColumns, type ImportedRow } from "@inventory/shared";
import Button, { buttonClass } from "@/app/(components)/Button";
import Card from "@/app/(components)/Card";
import { FormError } from "@/app/(components)/Field";
import Header from "@/app/(components)/Header";
import NotFound from "@/app/(components)/NotFound";
import { readApiError } from "@/lib/apiError";
import { formatCurrency } from "@/lib/currency";
import { useHasRole } from "@/lib/useCurrentUser";
import { useImportProductsMutation } from "@/state/api";
import { readProductFile, type ProductFile } from "./readProductFile";

const VISIBLE_ROWS = 100;
const headClass = "px-4 py-2.5 font-semibold";
const template = `data:text/csv;charset=utf-8,${encodeURIComponent(
  `${importColumns.map(({ label }) => label).join(",")}\r\n` +
    "FERN-01,Boston Fern,Ferns,,12.50,40,10,4.5,\r\n"
)}`;

const products = (count: number) =>
  `${count.toLocaleString()} ${count === 1 ? "product" : "products"}`;

type Preview = ProductFile & { fileName: string; checked: ImportedRow[] };

const ImportProducts = () => {
  const canManage = useHasRole("MANAGER");
  const [importProducts, { isLoading }] = useImportProductsMutation();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [created, setCreated] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!canManage) {
    return (
      <NotFound
        title="Only managers can import products"
        href="/products"
        linkLabel="Back to products"
      />
    );
  }

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // So that choosing the same file again, once corrected, is noticed.
    e.target.value = "";
    if (!file) return;
    setPreview(null);
    setCreated(null);
    setError(null);
    let contents: ProductFile;
    try {
      contents = await readProductFile(file);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "This file couldn't be read."
      );
      return;
    }
    try {
      const { rows: checked } = await importProducts({
        rows: contents.rows,
        dryRun: true,
      }).unwrap();
      setPreview({ ...contents, fileName: file.name, checked });
    } catch (err) {
      setError(readApiError(err).message);
    }
  };

  const handleImport = async () => {
    if (!preview) return;
    setError(null);
    try {
      const result = await importProducts({
        rows: preview.rows,
        dryRun: false,
      }).unwrap();
      if (result.created > 0) {
        setPreview(null);
        setCreated(result.created);
      } else {
        // Something changed since the check, e.g. a SKU is now taken.
        setPreview({ ...preview, checked: result.rows });
      }
    } catch (err) {
      setError(readApiError(err).message);
    }
  };

  const rows =
    preview?.checked.map((row, index) => ({
      ...row,
      source: preview.rows[index],
      number: preview.rowNumbers[index],
    })) ?? [];
  const problems = rows.filter(({ errors }) => errors.length > 0);
  const hasProblems = problems.length > 0;
  const listed = hasProblems ? problems : rows;

  return (
    <div className="flex max-w-5xl flex-col gap-5">
      <div>
        <Header name="Import products" />
        <p className="mt-1 text-muted">
          Add new products from a spreadsheet saved as CSV. You see what will be
          added before anything is saved.
        </p>
      </div>

      {created !== null && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-brand-soft px-4 py-3"
        >
          <p className="font-semibold text-brand">{products(created)} added.</p>
          <Link href="/products" className={buttonClass()}>
            See products
          </Link>
        </div>
      )}
      {error && <FormError message={error} />}

      <section className="flex flex-col gap-4 rounded-card border border-line bg-surface p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label
            className={`${buttonClass(preview ? "secondary" : "primary")} cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand ${
              isLoading ? "pointer-events-none opacity-50" : ""
            }`}
          >
            <FileUp className="h-4 w-4" aria-hidden />
            {preview ? "Choose another file" : "Choose a CSV file"}
            <input
              type="file"
              accept=".csv,.txt,text/csv"
              onChange={handleFile}
              disabled={isLoading}
              className="sr-only"
            />
          </label>
          <a
            href={template}
            download="products-template.csv"
            className="font-semibold text-brand hover:underline"
          >
            Download a template
          </a>
          {isLoading && (
            <span role="status" className="text-muted">
              Working…
            </span>
          )}
        </div>
        <p className="text-[13px] text-muted">
          Needs the columns{" "}
          {importColumns
            .filter(({ required }) => required)
            .map(({ label }) => label)
            .join(", ")}
          . Can also have{" "}
          {importColumns
            .filter(({ required }) => !required)
            .map(({ label }) => label)
            .join(", ")}
          . Suppliers must already be on the Suppliers page. Products that
          already exist aren&apos;t changed.
        </p>
      </section>

      {preview && (
        <Card
          title={
            hasProblems
              ? `${problems.length.toLocaleString()} of ${products(rows.length)} can't be added`
              : `${products(rows.length)} ready to add`
          }
          aside={
            <span className="break-all text-[13px] text-muted">
              {preview.fileName}
            </span>
          }
          className="overflow-hidden"
        >
          <div className="space-y-1 px-4 pb-3 text-[13px] text-muted">
            {hasProblems && (
              <p>
                Nothing has been added. Correct these rows in your spreadsheet
                and choose the file again.
              </p>
            )}
            {preview.ignoredColumns.length > 0 && (
              <p>Columns not used: {preview.ignoredColumns.join(", ")}</p>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-sunken text-xs text-muted">
                <tr>
                  <th scope="col" className={headClass}>
                    Row
                  </th>
                  <th scope="col" className={headClass}>
                    Name
                  </th>
                  {hasProblems ? (
                    <th scope="col" className={headClass}>
                      Problem
                    </th>
                  ) : (
                    <>
                      <th
                        scope="col"
                        className={`${headClass} hidden sm:table-cell`}
                      >
                        SKU
                      </th>
                      <th scope="col" className={`${headClass} text-right`}>
                        Price
                      </th>
                      <th scope="col" className={`${headClass} text-right`}>
                        Stock
                      </th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {listed.slice(0, VISIBLE_ROWS).map((row) => (
                  <tr
                    key={row.number}
                    className="border-t border-line align-top"
                  >
                    <td className="px-4 py-2.5 tabular-nums text-muted">
                      {row.number}
                    </td>
                    <td className="px-4 py-2.5 font-semibold">
                      {row.source.name}
                    </td>
                    {hasProblems ? (
                      <td className="px-4 py-2.5 text-danger">
                        {row.errors.map((message) => (
                          <p key={message}>{message}</p>
                        ))}
                      </td>
                    ) : (
                      <>
                        <td className="hidden px-4 py-2.5 font-mono text-xs text-muted sm:table-cell">
                          {row.source.sku?.trim() || "Generated"}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {row.price !== null && formatCurrency(row.price)}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {row.stockQuantity?.toLocaleString()}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {listed.length > VISIBLE_ROWS && (
            <p className="border-t border-line px-4 py-2.5 text-[13px] text-muted">
              And {(listed.length - VISIBLE_ROWS).toLocaleString()} more rows.
            </p>
          )}
          {!hasProblems && (
            <div className="flex justify-end gap-2 border-t border-line px-4 py-3">
              <Button variant="ghost" onClick={() => setPreview(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleImport}
                disabled={isLoading}
              >
                {isLoading ? "Adding..." : `Add ${products(rows.length)}`}
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
};

export default ImportProducts;
