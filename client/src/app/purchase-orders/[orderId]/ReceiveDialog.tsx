import { useState, type FormEvent } from "react";
import {
  receivePurchaseOrderSchema,
  toFieldErrors,
  type FieldErrors,
  type PurchaseOrder,
} from "@inventory/shared";
import Button from "@/app/(components)/Button";
import Dialog, { DialogBody, DialogFooter } from "@/app/(components)/Dialog";
import Field, { controlProps, FormError } from "@/app/(components)/Field";
import { readApiError } from "@/lib/apiError";
import { useReceivePurchaseOrderMutation } from "@/state/api";

type ReceiveDialogProps = { order: PurchaseOrder; onClose: () => void };

const ReceiveDialog = ({ order, onClose }: ReceiveDialogProps) => {
  const [quantities, setQuantities] = useState(() =>
    order.items.map((item) => String(item.quantity))
  );
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [receiveOrder, { isLoading }] = useReceivePurchaseOrderMutation();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const parsed = receivePurchaseOrderSchema.safeParse({
      items: order.items.map(({ productId }, index) => ({
        productId,
        quantity:
          quantities[index].trim() === "" ? NaN : Number(quantities[index]),
      })),
    });
    if (!parsed.success) {
      const errors = toFieldErrors(parsed.error.issues);
      setFieldErrors(errors);
      setFormError(errors.items?.[0] ?? null);
      return;
    }
    setFieldErrors({});
    try {
      await receiveOrder({
        orderId: order.orderId,
        body: parsed.data,
      }).unwrap();
      onClose();
    } catch (error) {
      setFormError(readApiError(error).message);
    }
  };

  return (
    <Dialog title="Receive order" onClose={onClose}>
      <form
        onSubmit={handleSubmit}
        className="flex min-h-0 flex-1 flex-col"
        noValidate
      >
        <DialogBody>
          <p className="text-muted">
            Enter what arrived. It&apos;s added to the stock and the order is
            closed; order anything still missing again.
          </p>
          {formError && <FormError message={formError} />}
          {order.items.map((item, index) => {
            const id = `received-${index}`;
            const error = fieldErrors[`items.${index}.quantity`]?.[0];
            const hint = `${item.quantity.toLocaleString()} ordered`;
            return (
              <Field
                key={item.productId}
                id={id}
                label={item.product.name}
                hint={hint}
                error={error}
              >
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={quantities[index]}
                  onChange={(e) =>
                    setQuantities((current) =>
                      current.map((value, i) =>
                        i === index ? e.target.value : value
                      )
                    )
                  }
                  {...controlProps(id, error, hint)}
                />
              </Field>
            );
          })}
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isLoading}>
            {isLoading ? "Saving..." : "Add to stock"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
};

export default ReceiveDialog;
