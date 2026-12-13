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
import Header from "@/app/(components)/Header";
import {
  Product,
  useAdjustStockMutation,
  useRecordPurchaseMutation,
  useRecordSaleMutation,
} from "@/state/api";
import { readApiError } from "@/lib/apiError";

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

  const inputClass = (field: string) =>
    `block w-full p-2 border-2 rounded-md ${
      fieldErrors[field] ? "border-red-500" : "border-gray-300"
    }`;
  const labelClass = "block text-sm font-medium text-gray-700";
  const fieldError = (field: string) =>
    fieldErrors[field] ? (
      <p id={`${field}-error`} className="mt-1 text-sm text-red-600">
        {fieldErrors[field][0]}
      </p>
    ) : null;
  const a11y = (field: string) => ({
    "aria-invalid": Boolean(fieldErrors[field]),
    "aria-describedby": fieldErrors[field] ? `${field}-error` : undefined,
  });

  const amountField = mode === "sale" ? "unitPrice" : "unitCost";

  return (
    <div
      className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-20"
      role="dialog"
      aria-modal="true"
      aria-labelledby="movement-title"
    >
      <div className="relative top-20 mx-auto p-5 border w-96 max-w-[calc(100%-2rem)] shadow-lg rounded-md bg-white">
        <div id="movement-title">
          <Header name={titles[mode]} />
        </div>
        <p className="mt-1 text-sm text-gray-500">
          {product.name} · {product.stockQuantity.toLocaleString()} in stock
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3" noValidate>
          {formError && (
            <div
              role="alert"
              className="p-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md"
            >
              {formError}
            </div>
          )}

          {mode === "adjustment" && (
            <fieldset>
              <legend className={labelClass}>Change</legend>
              <div className="mt-1 flex gap-4 text-sm text-gray-700">
                {(["remove", "add"] as const).map((value) => (
                  <label key={value} className="flex items-center gap-1">
                    <input
                      type="radio"
                      name="direction"
                      value={value}
                      checked={direction === value}
                      onChange={() => setDirection(value)}
                    />
                    {value === "remove" ? "Remove stock" : "Add stock"}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div>
            <label htmlFor="quantity" className={labelClass}>
              Quantity
            </label>
            <input
              id="quantity"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className={inputClass("quantity")}
              autoFocus
              {...a11y("quantity")}
            />
            {fieldError("quantity")}
          </div>

          {mode !== "adjustment" && (
            <div>
              <label htmlFor={amountField} className={labelClass}>
                {mode === "sale" ? "Unit price" : "Unit cost"}
              </label>
              <input
                id={amountField}
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={inputClass(amountField)}
                {...a11y(amountField)}
              />
              {fieldError(amountField)}
            </div>
          )}

          {mode === "adjustment" && (
            <div>
              <label htmlFor="reason" className={labelClass}>
                Reason
              </label>
              <select
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value as AdjustmentReason)}
                className={inputClass("reason")}
              >
                {adjustmentReasons.map((value) => (
                  <option key={value} value={value}>
                    {adjustmentReasonLabels[value]}
                  </option>
                ))}
              </select>
              {fieldError("reason")}
            </div>
          )}

          <div>
            <label htmlFor="note" className={labelClass}>
              Note{" "}
              {mode === "adjustment" && reason === "OTHER" ? "" : "(optional)"}
            </label>
            <textarea
              id="note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={inputClass("note")}
              {...a11y("note")}
            />
            {fieldError("note")}
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? "Saving..." : "Save"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="ml-2 px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-700"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StockMovementModal;
