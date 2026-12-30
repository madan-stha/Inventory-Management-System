import { useState, type FormEvent } from "react";
import {
  saveSupplierSchema,
  toFieldErrors,
  type FieldErrors,
  type Supplier,
} from "@inventory/shared";
import Button from "@/app/(components)/Button";
import Dialog, { DialogBody, DialogFooter } from "@/app/(components)/Dialog";
import Field, { controlProps, FormError } from "@/app/(components)/Field";
import { readApiError } from "@/lib/apiError";
import {
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
} from "@/state/api";

type SupplierFormDialogProps = {
  /** Edit this supplier; without it the form adds a new one. */
  supplier?: Supplier;
  onClose: () => void;
};

const SupplierFormDialog = ({ supplier, onClose }: SupplierFormDialogProps) => {
  const [name, setName] = useState(supplier?.name ?? "");
  const [email, setEmail] = useState(supplier?.email ?? "");
  const [phone, setPhone] = useState(supplier?.phone ?? "");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [createSupplier, createState] = useCreateSupplierMutation();
  const [updateSupplier, updateState] = useUpdateSupplierMutation();
  const isSaving = createState.isLoading || updateState.isLoading;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const parsed = saveSupplierSchema.safeParse({
      name,
      email: email.trim() || null,
      phone: phone.trim() || null,
    });
    if (!parsed.success) {
      setFieldErrors(toFieldErrors(parsed.error.issues));
      return;
    }
    setFieldErrors({});
    try {
      await (
        supplier
          ? updateSupplier({
              supplierId: supplier.supplierId,
              body: parsed.data,
            })
          : createSupplier(parsed.data)
      ).unwrap();
      onClose();
    } catch (error) {
      const apiError = readApiError(error);
      setFieldErrors(apiError.fieldErrors);
      setFormError(apiError.message);
    }
  };

  const error = (field: string) => fieldErrors[field]?.[0];

  return (
    <Dialog
      title={supplier ? "Edit supplier" : "New supplier"}
      onClose={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="flex min-h-0 flex-1 flex-col"
        noValidate
      >
        <DialogBody>
          {formError && <FormError message={formError} />}
          <Field id="name" label="Name" error={error("name")}>
            <input
              type="text"
              data-autofocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              {...controlProps("name", error("name"))}
            />
          </Field>
          <Field id="email" label="Email (optional)" error={error("email")}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              {...controlProps("email", error("email"))}
            />
          </Field>
          <Field id="phone" label="Phone (optional)" error={error("phone")}>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              {...controlProps("phone", error("phone"))}
            />
          </Field>
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSaving}>
            {isSaving
              ? "Saving..."
              : supplier
                ? "Save changes"
                : "Add supplier"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
};

export default SupplierFormDialog;
