"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { exportQuerySchema, toFieldErrors } from "@inventory/shared";
import Button, { buttonClass } from "@/app/(components)/Button";
import Dialog, { DialogBody, DialogFooter } from "@/app/(components)/Dialog";
import Field, { controlProps } from "@/app/(components)/Field";
import SegmentedControl from "@/app/(components)/SegmentedControl";

type Kind = "products" | "sales" | "purchases";

const descriptions: Record<Kind, string> = {
  products:
    "Every active product, in the same columns that importing uses. Archived products are left out.",
  sales: "One row for every sale on these days.",
  purchases: "One row for every purchase on these days.",
};

const DAY_MS = 24 * 60 * 60 * 1000;
const toDay = (time: number) => new Date(time).toISOString().slice(0, 10);

const ExportDialog = ({ onClose }: { onClose: () => void }) => {
  const [kind, setKind] = useState<Kind>("products");
  const [to, setTo] = useState(() => toDay(Date.now()));
  const [from, setFrom] = useState(() => toDay(Date.now() - 29 * DAY_MS));

  const range = exportQuerySchema.safeParse({ from, to });
  const errors =
    kind === "products" || range.success
      ? {}
      : toFieldErrors(range.error.issues);
  const isValid = Object.keys(errors).length === 0;
  const href =
    kind === "products"
      ? "/api/exports/products.csv"
      : `/api/exports/${kind}.csv?${new URLSearchParams({ from, to })}`;

  return (
    <Dialog title="Export" onClose={onClose}>
      <DialogBody>
        <SegmentedControl<Kind>
          label="What to export"
          value={kind}
          options={[
            { value: "products", label: "Products" },
            { value: "sales", label: "Sales" },
            { value: "purchases", label: "Purchases" },
          ]}
          onChange={setKind}
        />
        <p className="text-muted">
          {descriptions[kind]} Opens in Excel or Google Sheets.
        </p>
        {kind !== "products" && (
          <div className="grid grid-cols-2 gap-4">
            <Field id="from" label="From" error={errors.from?.[0]}>
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                {...controlProps("from", errors.from?.[0])}
              />
            </Field>
            <Field
              id="to"
              label="To"
              hint="Days and times are in UTC"
              error={errors.to?.[0]}
            >
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                {...controlProps("to", errors.to?.[0], "UTC")}
              />
            </Field>
          </div>
        )}
      </DialogBody>
      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
        {isValid ? (
          // The server names the file.
          <a href={href} download className={buttonClass("primary")}>
            <Download className="h-4 w-4" aria-hidden />
            Download CSV
          </a>
        ) : (
          <Button variant="primary" disabled>
            <Download className="h-4 w-4" aria-hidden />
            Download CSV
          </Button>
        )}
      </DialogFooter>
    </Dialog>
  );
};

/** A button that opens the export dialog. */
export const ExportButton = () => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setIsOpen(true)}>
        <Download className="h-4 w-4" aria-hidden />
        Export
      </Button>
      {isOpen && <ExportDialog onClose={() => setIsOpen(false)} />}
    </>
  );
};
