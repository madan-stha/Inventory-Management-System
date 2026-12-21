"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import {
  createProductSchema,
  toFieldErrors,
  updateProductSchema,
  type FieldErrors,
  type Product,
} from "@inventory/shared";
import Header from "@/app/(components)/Header";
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

  const labelClass = "block text-sm font-medium text-gray-700";
  const fieldError = (field: keyof FormValues) =>
    fieldErrors[field] ? (
      <p id={`${field}-error`} className="mt-1 text-sm text-red-600">
        {fieldErrors[field][0]}
      </p>
    ) : null;
  const fieldProps = (field: keyof FormValues) => ({
    id: field,
    name: field,
    value: values[field],
    onChange: handleChange,
    className: `block w-full p-2 border-2 rounded-md ${
      fieldErrors[field] ? "border-red-500" : "border-gray-300"
    }`,
    "aria-invalid": Boolean(fieldErrors[field]),
    "aria-describedby": fieldErrors[field] ? `${field}-error` : undefined,
  });

  return (
    <div
      className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-20"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
    >
      <div className="relative my-10 mx-auto p-5 border w-full max-w-lg shadow-lg rounded-md bg-white">
        <div id="product-form-title">
          <Header name={isEdit ? "Edit product" : "Create new product"} />
        </div>
        <form onSubmit={handleSubmit} className="mt-5 space-y-3" noValidate>
          {(formError || fieldErrors._root) && (
            <div
              role="alert"
              className="p-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md"
            >
              {formError ?? fieldErrors._root?.[0]}
            </div>
          )}

          <div>
            <label htmlFor="name" className={labelClass}>
              Name
            </label>
            <input type="text" autoFocus {...fieldProps("name")} />
            {fieldError("name")}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="sku" className={labelClass}>
                SKU
              </label>
              <input
                type="text"
                placeholder={isEdit ? undefined : "Leave blank to generate"}
                {...fieldProps("sku")}
              />
              {fieldError("sku")}
            </div>
            <div>
              <label htmlFor="price" className={labelClass}>
                Price
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                {...fieldProps("price")}
              />
              {fieldError("price")}
            </div>

            {!isEdit && (
              <div>
                <label htmlFor="stockQuantity" className={labelClass}>
                  Opening stock
                </label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  inputMode="numeric"
                  {...fieldProps("stockQuantity")}
                />
                {fieldError("stockQuantity")}
              </div>
            )}
            <div>
              <label htmlFor="reorderLevel" className={labelClass}>
                Reorder level
              </label>
              <input
                type="number"
                step="1"
                min="0"
                inputMode="numeric"
                {...fieldProps("reorderLevel")}
              />
              {fieldError("reorderLevel")}
            </div>

            <div>
              <label htmlFor="category" className={labelClass}>
                Category (optional)
              </label>
              <input
                type="text"
                list="category-options"
                {...fieldProps("category")}
              />
              <datalist id="category-options">
                {categories.map((category) => (
                  <option key={category} value={category} />
                ))}
              </datalist>
              {fieldError("category")}
            </div>
            <div>
              <label htmlFor="supplierId" className={labelClass}>
                Supplier (optional)
              </label>
              <select {...fieldProps("supplierId")}>
                <option value="">No supplier</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.supplierId} value={supplier.supplierId}>
                    {supplier.name}
                  </option>
                ))}
              </select>
              {fieldError("supplierId")}
            </div>

            <div>
              <label htmlFor="rating" className={labelClass}>
                Rating (optional, 0–5)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="5"
                inputMode="decimal"
                {...fieldProps("rating")}
              />
              {fieldError("rating")}
            </div>
          </div>

          <div>
            <label htmlFor="imageUrl" className={labelClass}>
              Image URL (optional)
            </label>
            <input
              type="url"
              placeholder="https://…"
              {...fieldProps("imageUrl")}
            />
            {fieldError("imageUrl")}
          </div>

          {isEdit && (
            <p className="text-xs text-gray-500">
              Stock isn&apos;t edited here. Record a sale, purchase or
              adjustment so the change appears in the history.
            </p>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? "Saving..." : isEdit ? "Save changes" : "Create"}
            </button>
            <button
              onClick={onClose}
              type="button"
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

export default ProductFormModal;
