"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import {
  createProductSchema,
  toFieldErrors,
  updateProductSchema,
  type FieldErrors,
  type Product,
} from "@inventory/shared";
import Button from "@/app/(components)/Button";
import Dialog, { DialogBody, DialogFooter } from "@/app/(components)/Dialog";
import Field, { controlProps, FormError } from "@/app/(components)/Field";
import ProductImage from "@/app/(components)/ProductImage";
import {
  useCreateProductMutation,
  useGetCategoriesQuery,
  useGetSuppliersQuery,
  useUpdateProductMutation,
} from "@/state/api";
import { readApiError } from "@/lib/apiError";

type ProductFormModalProps = {
  /** Edit this product; without it the form creates a new one. */
  product?: Product;
  onClose: () => void;
  onSaved?: (product: Product) => void;
};

// Inputs hold raw strings, converted on submit, so an empty field shows a
// validation message instead of silently becoming NaN or 0.
type FormValues = {
  name: string;
  sku: string;
  price: string;
  stockQuantity: string;
  reorderLevel: string;
  category: string;
  supplierId: string;
  rating: string;
  imageUrl: string;
};

const legendClass =
  "float-left mb-3 w-full text-[13px] font-semibold text-muted [&+*]:clear-both";

const toNumber = (value: string) => (value.trim() === "" ? NaN : Number(value));
const blankToNull = (value: string) => (value.trim() === "" ? null : value);

const initialValues = (product?: Product): FormValues => ({
  name: product?.name ?? "",
  sku: product?.sku ?? "",
  price: product ? product.price.toFixed(2) : "",
  stockQuantity: "",
  reorderLevel: String(product?.reorderLevel ?? 10),
  category: product?.category ?? "",
  supplierId: product?.supplierId ?? "",
  rating: product?.rating != null ? String(product.rating) : "",
  imageUrl: product?.imageUrl ?? "",
});

const ProductFormModal = ({
  product,
  onClose,
  onSaved,
}: ProductFormModalProps) => {
  const isEdit = Boolean(product);
  const [values, setValues] = useState<FormValues>(() =>
    initialValues(product)
  );
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const { data: categories = [] } = useGetCategoriesQuery();
  const { data: suppliers = [] } = useGetSuppliersQuery();
  const [createProduct, createState] = useCreateProductMutation();
  const [updateProduct, updateState] = useUpdateProductMutation();
  const isSubmitting = createState.isLoading || updateState.isLoading;

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setValues((current) => ({ ...current, [name]: value }));
    if (fieldErrors[name]) {
      const { [name]: _cleared, ...rest } = fieldErrors;
      setFieldErrors(rest);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const common = {
      name: values.name,
      price: toNumber(values.price),
      reorderLevel: toNumber(values.reorderLevel),
    };

    // Validate with the same schema the server uses, then send.
    let save: () => Promise<Product>;
    if (product) {
      const parsed = updateProductSchema.safeParse({
        ...common,
        sku: values.sku,
        // Empty optional fields clear the stored value.
        category: blankToNull(values.category),
        supplierId: blankToNull(values.supplierId),
        imageUrl: blankToNull(values.imageUrl),
        rating: values.rating.trim() === "" ? null : toNumber(values.rating),
      });
      if (!parsed.success) {
        setFieldErrors(toFieldErrors(parsed.error.issues));
        return;
      }
      save = () =>
        updateProduct({
          productId: product.productId,
          changes: parsed.data,
        }).unwrap();
    } else {
      const parsed = createProductSchema.safeParse({
        ...common,
        stockQuantity: toNumber(values.stockQuantity),
        sku: blankToNull(values.sku) ?? undefined,
        category: blankToNull(values.category) ?? undefined,
        supplierId: blankToNull(values.supplierId) ?? undefined,
        imageUrl: blankToNull(values.imageUrl) ?? undefined,
        rating:
          values.rating.trim() === "" ? undefined : toNumber(values.rating),
      });
      if (!parsed.success) {
        setFieldErrors(toFieldErrors(parsed.error.issues));
        return;
      }
      save = () => createProduct(parsed.data).unwrap();
    }

    setFieldErrors({});
    try {
      const saved = await save();
      onSaved?.(saved);
      onClose();
    } catch (error) {
      const apiError = readApiError(
        error,
        `Could not ${isEdit ? "save" : "create"} the product. Please try again.`
      );
      setFieldErrors(apiError.fieldErrors);
      setFormError(apiError.message);
    }
  };

  const field = (name: keyof FormValues, hint?: string) => ({
    ...controlProps(name, fieldErrors[name]?.[0], hint),
    name,
    value: values[name],
    onChange: handleChange,
  });
  const error = (name: keyof FormValues) => fieldErrors[name]?.[0];
  const skuHint = isEdit ? undefined : "Leave blank to generate one";
  const rootError = formError ?? fieldErrors._root?.[0];

  return (
    <Dialog
      title={isEdit ? "Edit product" : "New product"}
      variant="sheet"
      onClose={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="flex min-h-0 flex-1 flex-col"
        noValidate
      >
        <DialogBody>
          {rootError && <FormError message={rootError} />}

          <fieldset className="space-y-4">
            <legend className={legendClass}>Basics</legend>
            <Field id="name" label="Name" error={error("name")}>
              <input type="text" data-autofocus {...field("name")} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="sku" label="SKU" hint={skuHint} error={error("sku")}>
                <input type="text" {...field("sku", skuHint)} />
              </Field>
              <Field
                id="category"
                label="Category (optional)"
                error={error("category")}
              >
                <input
                  type="text"
                  list="category-options"
                  {...field("category")}
                />
                <datalist id="category-options">
                  {categories.map((category) => (
                    <option key={category} value={category} />
                  ))}
                </datalist>
              </Field>
            </div>
          </fieldset>

          <fieldset className="space-y-4 border-t border-line pt-4">
            <legend className={legendClass}>Price and stock</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="price" label="Price ($)" error={error("price")}>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  {...field("price")}
                />
              </Field>
              {!isEdit && (
                <Field
                  id="stockQuantity"
                  label="Opening stock"
                  error={error("stockQuantity")}
                >
                  <input
                    type="number"
                    step="1"
                    min="0"
                    inputMode="numeric"
                    {...field("stockQuantity")}
                  />
                </Field>
              )}
              <Field
                id="reorderLevel"
                label="Reorder level"
                error={error("reorderLevel")}
              >
                <input
                  type="number"
                  step="1"
                  min="0"
                  inputMode="numeric"
                  {...field("reorderLevel")}
                />
              </Field>
            </div>
            {isEdit && (
              <p className="text-xs text-muted">
                To change the stock, record a sale, purchase or adjustment on
                the product page. That keeps the history complete.
              </p>
            )}
          </fieldset>

          <fieldset className="space-y-4 border-t border-line pt-4">
            <legend className={legendClass}>Supplier and details</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="supplierId"
                label="Supplier (optional)"
                error={error("supplierId")}
              >
                <select {...field("supplierId")}>
                  <option value="">No supplier</option>
                  {suppliers.map((supplier) => (
                    <option
                      key={supplier.supplierId}
                      value={supplier.supplierId}
                    >
                      {supplier.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                id="rating"
                label="Rating, 0 to 5 (optional)"
                error={error("rating")}
              >
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="5"
                  inputMode="decimal"
                  {...field("rating")}
                />
              </Field>
            </div>
            <div className="flex items-start gap-3">
              <ProductImage
                src={values.imageUrl.trim()}
                alt="Image preview"
                className="h-16 w-16"
              />
              <div className="min-w-0 flex-1">
                <Field
                  id="imageUrl"
                  label="Image link (optional)"
                  error={error("imageUrl")}
                >
                  <input
                    type="url"
                    placeholder="https://"
                    {...field("imageUrl")}
                  />
                </Field>
              </div>
            </div>
          </fieldset>
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting
              ? "Saving..."
              : isEdit
                ? "Save changes"
                : "Create product"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
};

export default ProductFormModal;
