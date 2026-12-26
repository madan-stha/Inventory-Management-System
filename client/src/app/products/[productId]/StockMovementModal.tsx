"use client";

import { FormEvent, useState } from "react";
import {
  adjustmentReasonLabels,
  adjustmentReasons,
  recordPurchaseSchema,
  recordSaleSchema,
  stockAdjustmentSchema,
  toFieldErrors,
  type AdjustmentReason,
  type FieldErrors,
} from "@inventory/shared";
import Button from "@/app/(components)/Button";
import Dialog, { DialogBody, DialogFooter } from "@/app/(components)/Dialog";
import Field, { controlProps, FormError } from "@/app/(components)/Field";
import ProductImage from "@/app/(components)/ProductImage";
import SegmentedControl from "@/app/(components)/SegmentedControl";
import {
  Product,
  useAdjustStockMutation,
  useRecordPurchaseMutation,
  useRecordSaleMutation,
} from "@/state/api";
import { readApiError } from "@/lib/apiError";
import { formatCurrency } from "@/lib/currency";

export type MovementMode = "sale" | "purchase" | "adjustment";

const titles: Record<MovementMode, string> = {
  sale: "Record sale",
  purchase: "Record purchase",
  adjustment: "Adjust stock",
};

type Props = {
  mode: MovementMode;
  product: Product;
  onClose: () => void;
};

const toNumber = (value: string) => (value.trim() === "" ? NaN : Number(value));

const StockMovementModal = ({ mode, product, onClose }: Props) => {
  const [quantity, setQuantity] = useState("");
  const [amount, setAmount] = useState(
    mode === "sale" ? product.price.toFixed(2) : ""
  );
  const [direction, setDirection] = useState<"add" | "remove">("remove");
  const [reason, setReason] = useState<AdjustmentReason>("COUNT_CORRECTION");
  const [note, setNote] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const [recordSale, saleState] = useRecordSaleMutation();
  const [recordPurchase, purchaseState] = useRecordPurchaseMutation();
  const [adjustStock, adjustState] = useAdjustStockMutation();
  const isSubmitting =
    saleState.isLoading || purchaseState.isLoading || adjustState.isLoading;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    const qty = toNumber(quantity);
    const trimmedNote = note.trim() || undefined;

    // Validate with the same schema the server uses, then send.
    let request: () => Promise<unknown>;
    if (mode === "sale") {
      const parsed = recordSaleSchema.safeParse({
        productId: product.productId,
        quantity: qty,
        unitPrice: toNumber(amount),
        note: trimmedNote,
      });
      if (!parsed.success)
        return setFieldErrors(toFieldErrors(parsed.error.issues));
      request = () => recordSale(parsed.data).unwrap();
    } else if (mode === "purchase") {
      const parsed = recordPurchaseSchema.safeParse({
        productId: product.productId,
        quantity: qty,
        unitCost: toNumber(amount),
        note: trimmedNote,
      });
      if (!parsed.success)
        return setFieldErrors(toFieldErrors(parsed.error.issues));
      request = () => recordPurchase(parsed.data).unwrap();
    } else {
      const parsed = stockAdjustmentSchema.safeParse({
        productId: product.productId,
        quantityChange: direction === "remove" ? -qty : qty,
        reason,
        note: trimmedNote,
      });
      if (!parsed.success) {
        const errors = toFieldErrors(parsed.error.issues);
        // The form asks for a positive quantity plus a direction.
        if (errors.quantityChange) errors.quantity = errors.quantityChange;
        return setFieldErrors(errors);
      }
      request = () => adjustStock(parsed.data).unwrap();
    }

    setFieldErrors({});
    try {
      await request();
      onClose();
    } catch (error) {
      const apiError = readApiError(error);
      setFieldErrors(apiError.fieldErrors);
      setFormError(apiError.message);
    }
  };

  const error = (field: string) => fieldErrors[field]?.[0];
  const amountField = mode === "sale" ? "unitPrice" : "unitCost";
  const amountHint = mode === "sale" ? "Starts at the list price" : undefined;

  // What saving would do, once the quantity makes sense.
  const qty = toNumber(quantity);
  const isWhole = Number.isInteger(qty) && qty > 0;
  const isRemoval =
    mode === "sale" || (mode === "adjustment" && direction === "remove");
  const stockAfter = product.stockQuantity + (isRemoval ? -qty : qty);
  const isShort = isWhole && stockAfter < 0;
  const total = qty * toNumber(amount);
  const quantityError = isShort
    ? `Only ${product.stockQuantity.toLocaleString()} in stock`
    : error("quantity");

  return (
    <Dialog title={titles[mode]} onClose={onClose}>
      <form
        onSubmit={handleSubmit}
        className="flex min-h-0 flex-1 flex-col"
        noValidate
      >
        <DialogBody>
          <div className="flex items-center gap-3 rounded-control bg-sunken p-2.5">
            <ProductImage src={product.imageUrl} alt="" className="h-10 w-10" />
            <div className="min-w-0">
              <p className="truncate font-semibold">{product.name}</p>
              <p className="text-xs text-muted">
                <span className="font-mono">{product.sku}</span>,{" "}
                {product.stockQuantity.toLocaleString()} in stock
              </p>
            </div>
          </div>
          {formError && <FormError message={formError} />}

          {mode === "adjustment" && (
            <SegmentedControl
              label="Change"
              value={direction}
              options={[
                { value: "remove", label: "Remove stock" },
                { value: "add", label: "Add stock" },
              ]}
              onChange={setDirection}
            />
          )}

          <div className="grid grid-cols-2 gap-4">
            <Field id="quantity" label="Quantity" error={quantityError}>
              <input
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                data-autofocus
                {...controlProps("quantity", quantityError)}
              />
            </Field>
            {mode === "adjustment" ? (
              <Field id="reason" label="Reason" error={error("reason")}>
                <select
                  value={reason}
                  onChange={(e) =>
                    setReason(e.target.value as AdjustmentReason)
                  }
                  {...controlProps("reason", error("reason"))}
                >
                  {adjustmentReasons.map((value) => (
                    <option key={value} value={value}>
                      {adjustmentReasonLabels[value]}
                    </option>
                  ))}
                </select>
              </Field>
            ) : (
              <Field
                id={amountField}
                label={mode === "sale" ? "Unit price ($)" : "Unit cost ($)"}
                hint={amountHint}
                error={error(amountField)}
              >
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  {...controlProps(amountField, error(amountField), amountHint)}
                />
              </Field>
            )}
          </div>

          <Field
            id="note"
            label={
              mode === "adjustment" && reason === "OTHER"
                ? "Note"
                : "Note (optional)"
            }
            error={error("note")}
          >
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              {...controlProps("note", error("note"))}
            />
          </Field>
        </DialogBody>
        <DialogFooter>
          <p className="mr-auto text-[13px] text-muted" aria-live="polite">
            {isWhole && !isShort && (
              <>
                Stock {product.stockQuantity.toLocaleString()} →{" "}
                <b className="font-semibold text-ink">
                  {stockAfter.toLocaleString()}
                </b>
                {mode !== "adjustment" && total >= 0 && (
                  <>, total {formatCurrency(total)}</>
                )}
              </>
            )}
          </p>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting || isShort}
          >
            {isSubmitting ? "Saving..." : titles[mode]}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
};

export default StockMovementModal;
