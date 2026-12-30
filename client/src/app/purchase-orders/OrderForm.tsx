import { useState, type FormEvent } from "react";
import { skipToken } from "@reduxjs/toolkit/query";
import { Trash2 } from "lucide-react";
import {
  needsOrdering,
  savePurchaseOrderSchema,
  suggestedQuantity,
  toFieldErrors,
  type FieldErrors,
  type PurchaseOrder,
  type SupplierProduct,
} from "@inventory/shared";
import Button from "@/app/(components)/Button";
import Card from "@/app/(components)/Card";
import Field, {
  controlProps,
  FormError,
  inputClass,
} from "@/app/(components)/Field";
import { readApiError } from "@/lib/apiError";
import { formatCurrency } from "@/lib/currency";
import {
  useCreatePurchaseOrderMutation,
  useGetSupplierQuery,
  useGetSuppliersQuery,
  useUpdatePurchaseOrderMutation,
} from "@/state/api";

// Inputs hold raw strings, converted on submit, so an empty field shows a
// validation message instead of silently becoming 0.
type Line = {
  productId: string;
  name: string;
  quantity: string;
  unitCost: string;
};

const toNumber = (value: string) => (value.trim() === "" ? NaN : Number(value));

const toLine = (product: SupplierProduct): Line => ({
  productId: product.productId,
  name: product.name,
  quantity: String(suggestedQuantity(product)),
  unitCost: product.lastCost?.toFixed(2) ?? "",
});

type OrderFormProps = {
  /** Edit this draft; without it the form creates a new one. */
  order?: PurchaseOrder;
  /** For a new order: start with this supplier and product. */
  initialSupplierId?: string;
  initialProductId?: string;
  onSaved: (order: PurchaseOrder) => void;
  onCancel: () => void;
};

const OrderForm = ({
  order,
  initialSupplierId = "",
  initialProductId,
  onSaved,
  onCancel,
}: OrderFormProps) => {
  const [supplierId, setSupplierId] = useState(
    order?.supplier.supplierId ?? initialSupplierId
  );
  const [note, setNote] = useState(order?.note ?? "");
  // Null until the user changes something: the starting lines need the
  // supplier's products, which are still loading at first.
  const [editedLines, setEditedLines] = useState<Line[] | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const { data: suppliers = [] } = useGetSuppliersQuery();
  const { currentData: supplier, isError: isSupplierError } =
    useGetSupplierQuery(supplierId || skipToken);
  const [createOrder, createState] = useCreatePurchaseOrderMutation();
  const [updateOrder, updateState] = useUpdatePurchaseOrderMutation();
  const isSaving = createState.isLoading || updateState.isLoading;

  const products = supplier?.products ?? [];
  const startingLines: Line[] = order
    ? order.items.map((item) => ({
        productId: item.productId,
        name: item.product.name,
        quantity: String(item.quantity),
        unitCost: item.unitCost.toFixed(2),
      }))
    : products
        .filter((product) => product.productId === initialProductId)
        .map(toLine);
  const lines = editedLines ?? startingLines;

  const changeLines = (next: Line[]) => {
    setEditedLines(next);
    // Errors belong to a position, which may have changed.
    setFieldErrors({});
  };
  const changeLine = (index: number, changes: Partial<Line>) =>
    changeLines(
      lines.map((line, i) => (i === index ? { ...line, ...changes } : line))
    );

  const added = new Set(lines.map((line) => line.productId));
  const available = products.filter(({ productId }) => !added.has(productId));
  const lowAvailable = available.filter(needsOrdering);
  const total = lines.reduce((sum, line) => {
    const lineTotal = toNumber(line.quantity) * toNumber(line.unitCost);
    return Number.isFinite(lineTotal) ? sum + lineTotal : sum;
  }, 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const parsed = savePurchaseOrderSchema.safeParse({
      supplierId,
      note: note.trim() || undefined,
      items: lines.map((line) => ({
        productId: line.productId,
        quantity: toNumber(line.quantity),
        unitCost: toNumber(line.unitCost),
      })),
    });
    if (!parsed.success) {
      setFieldErrors(toFieldErrors(parsed.error.issues));
      return;
    }
    setFieldErrors({});
    try {
      onSaved(
        await (
          order
            ? updateOrder({ orderId: order.orderId, body: parsed.data })
            : createOrder(parsed.data)
        ).unwrap()
      );
    } catch (error) {
      const apiError = readApiError(error);
      setFieldErrors(apiError.fieldErrors);
      setFormError(apiError.message);
    }
  };

  const error = (field: string) => fieldErrors[field]?.[0];

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex max-w-4xl flex-col gap-5"
    >
      {formError && <FormError message={formError} />}
      <div className="grid gap-4 rounded-card border border-line bg-surface p-4 sm:grid-cols-2">
        <Field id="supplierId" label="Supplier" error={error("supplierId")}>
          <select
            value={supplierId}
            onChange={(e) => {
              setSupplierId(e.target.value);
              // Another supplier has other products.
              changeLines([]);
            }}
            {...controlProps("supplierId", error("supplierId"))}
          >
            <option value="">Choose a supplier</option>
            {suppliers.map((option) => (
              <option key={option.supplierId} value={option.supplierId}>
                {option.name}
              </option>
            ))}
          </select>
        </Field>
        <Field id="note" label="Note (optional)" error={error("note")}>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            {...controlProps("note", error("note"))}
          />
        </Field>
      </div>

      <Card
        title="Products"
        aside={
          lowAvailable.length > 0 && (
            <Button
              onClick={() =>
                changeLines([...lines, ...lowAvailable.map(toLine)])
              }
            >
              Add {lowAvailable.length} low on stock
            </Button>
          )
        }
        footer={
          <span className="ml-auto text-sm text-ink">
            Total <b className="font-semibold">{formatCurrency(total)}</b>
          </span>
        }
      >
        {lines.length > 0 && (
          <ul>
            {lines.map((line, index) => {
              const product = products.find(
                ({ productId }) => productId === line.productId
              );
              const problem =
                error(`items.${index}.productId`) ??
                error(`items.${index}.quantity`) ??
                error(`items.${index}.unitCost`);
              return (
                <li
                  key={line.productId}
                  className="grid grid-cols-[1fr_1fr_auto] items-end gap-x-3 gap-y-2 border-t border-line px-4 py-3 sm:grid-cols-[1fr_7rem_8rem_auto]"
                >
                  <div className="col-span-3 self-center sm:col-span-1">
                    <p className="font-semibold">{line.name}</p>
                    {product && (
                      <p className="text-xs text-muted">
                        {product.stockQuantity} in stock, reorder at{" "}
                        {product.reorderLevel}
                        {product.onOrder > 0 && `, ${product.onOrder} on order`}
                      </p>
                    )}
                  </div>
                  <label className="text-xs text-muted">
                    Quantity
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={line.quantity}
                      onChange={(e) =>
                        changeLine(index, { quantity: e.target.value })
                      }
                      aria-label={`Quantity of ${line.name}`}
                      aria-invalid={Boolean(error(`items.${index}.quantity`))}
                      className={`mt-1 ${inputClass(
                        Boolean(error(`items.${index}.quantity`))
                      )}`}
                    />
                  </label>
                  <label className="text-xs text-muted">
                    Unit cost ($)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={line.unitCost}
                      onChange={(e) =>
                        changeLine(index, { unitCost: e.target.value })
                      }
                      aria-label={`Unit cost of ${line.name} ($)`}
                      aria-invalid={Boolean(error(`items.${index}.unitCost`))}
                      className={`mt-1 ${inputClass(
                        Boolean(error(`items.${index}.unitCost`))
                      )}`}
                    />
                  </label>
                  <Button
                    variant="ghost"
                    aria-label={`Remove ${line.name}`}
                    onClick={() =>
                      changeLines(lines.filter((_, i) => i !== index))
                    }
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                  {problem && (
                    <p
                      role="alert"
                      className="col-span-full text-xs font-medium text-danger"
                    >
                      {problem}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <div className="border-t border-line p-4">
          {isSupplierError ? (
            <p className="text-danger">
              Couldn&apos;t load this supplier&apos;s products.
            </p>
          ) : !supplierId ? (
            <p className="text-muted">Choose a supplier to see its products.</p>
          ) : !supplier ? (
            <p className="text-muted">Loading products…</p>
          ) : products.length === 0 ? (
            <p className="text-muted">
              No products have this supplier yet. Edit a product to set its
              supplier.
            </p>
          ) : (
            available.length > 0 && (
              <select
                aria-label="Add a product"
                value=""
                onChange={(e) => {
                  const product = available.find(
                    ({ productId }) => productId === e.target.value
                  );
                  if (product) changeLines([...lines, toLine(product)]);
                }}
                className={inputClass()}
              >
                <option value="">Add a product…</option>
                {available.map((product) => (
                  <option key={product.productId} value={product.productId}>
                    {product.name} ({product.stockQuantity} in stock)
                  </option>
                ))}
              </select>
            )
          )}
          {error("items") && (
            <p role="alert" className="mt-2 text-xs font-medium text-danger">
              {error("items")}
            </p>
          )}
        </div>
      </Card>

      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={isSaving}>
          {isSaving ? "Saving..." : order ? "Save changes" : "Save draft"}
        </Button>
      </div>
    </form>
  );
};

export default OrderForm;
