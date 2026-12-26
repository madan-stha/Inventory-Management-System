import { z } from "zod";
import { paginationQuerySchema } from "./pagination";

const name = z
  .string({ error: "Name is required" })
  .trim()
  .min(1, "Name is required")
  .max(200, "Name must be 200 characters or fewer");
const price = z
  .number({ error: "Price must be a number" })
  .min(0, "Price must be 0 or more")
  .max(1_000_000, "Price must be 1,000,000 or less")
  .refine(
    (n) => Math.round(n * 100) === Number((n * 100).toFixed(6)),
    "Price can have at most 2 decimal places"
  );
const rating = z
  .number({ error: "Rating must be a number" })
  .min(0, "Rating must be between 0 and 5")
  .max(5, "Rating must be between 0 and 5");
export const SKU_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const sku = z
  .string({ error: "SKU must be text" })
  .trim()
  .min(1, "SKU is required")
  .max(40, "SKU must be 40 characters or fewer")
  .regex(
    SKU_PATTERN,
    "SKU can only use letters, numbers, dots, dashes and underscores"
  )
  .transform((value) => value.toUpperCase());
const category = z
  .string({ error: "Category must be text" })
  .trim()
  .min(1, "Category can't be empty")
  .max(60, "Category must be 60 characters or fewer");
const supplierId = z.string({ error: "Supplier must be an id" }).trim().min(1);
const reorderLevel = z
  .number({ error: "Reorder level must be a number" })
  .int("Reorder level must be a whole number")
  .min(0, "Reorder level must be 0 or more")
  .max(1_000_000, "Reorder level must be 1,000,000 or less");
const imageUrl = z
  .string({ error: "Image URL must be text" })
  .trim()
  .max(2000, "Image URL must be 2000 characters or fewer")
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }, "Image URL must be a full http(s) address");

export const createProductSchema = z.object({
  // Optional: the server generates one when omitted.
  productId: z.string().trim().min(1).max(64).optional(),
  name,
  price,
  // Opening stock. After creation, stock only changes through sales,
  // purchases and adjustments, so it has an audit trail.
  stockQuantity: z
    .number({ error: "Stock quantity must be a number" })
    .int("Stock quantity must be a whole number")
    .min(0, "Stock quantity must be 0 or more")
    .max(1_000_000, "Stock quantity must be 1,000,000 or less"),
  rating: rating.optional(),
  // Optional: the server generates one when omitted.
  sku: sku.optional(),
  category: category.optional(),
  supplierId: supplierId.optional(),
  reorderLevel: reorderLevel.default(10),
  imageUrl: imageUrl.optional(),
});

/** Parsed body (defaults applied), as the server sees it. */
export type CreateProductInput = z.infer<typeof createProductSchema>;
/** Body as a client sends it. */
export type CreateProductRequest = z.input<typeof createProductSchema>;

/**
 * Edit a product. Every field is optional; null clears an optional field.
 * Stock is deliberately not editable here: use a sale, purchase or adjustment.
 */
export const updateProductSchema = z
  .strictObject(
    {
      name: name.optional(),
      price: price.optional(),
      sku: sku.optional(),
      rating: rating.nullable().optional(),
      category: category.nullable().optional(),
      supplierId: supplierId.nullable().optional(),
      reorderLevel: reorderLevel.optional(),
      imageUrl: imageUrl.nullable().optional(),
    },
    {
      error: (issue) =>
        issue.code === "unrecognized_keys" &&
        issue.keys.includes("stockQuantity")
          ? "Stock can't be edited directly: record a sale, purchase or adjustment"
          : undefined,
    }
  )
  .refine((body) => Object.keys(body).length > 0, {
    message: "Nothing to update",
    // Only when the object itself is valid, so errors aren't doubled up.
    when: (payload) => payload.issues.length === 0,
  });

export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export const productStatuses = ["active", "archived", "all"] as const;
export type ProductStatus = (typeof productStatuses)[number];

/** A product as the API returns it. */
export interface Product {
  productId: string;
  sku: string;
  name: string;
  price: number;
  rating: number | null;
  stockQuantity: number;
  reorderLevel: number;
  category: string | null;
  supplierId: string | null;
  supplier: { supplierId: string; name: string } | null;
  imageUrl: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Supplier {
  supplierId: string;
  name: string;
  email: string | null;
  phone: string | null;
}

export const productSortFields = [
  "name",
  "sku",
  "price",
  "rating",
  "stockQuantity",
] as const;

export type ProductSortField = (typeof productSortFields)[number];

export const productQuerySchema = paginationQuerySchema.extend({
  search: z
    .string({ error: "search must be a single string" })
    .trim()
    .max(100, "search must be 100 characters or fewer")
    .optional(),
  sortBy: z
    .enum(productSortFields, {
      error: `sortBy must be one of: ${productSortFields.join(", ")}`,
    })
    .default("name"),
  category: z
    .string({ error: "category must be a single string" })
    .trim()
    .max(60)
    .optional(),
  supplierId: z
    .string({ error: "supplierId must be a single string" })
    .trim()
    .max(100)
    .optional(),
  status: z
    .enum(productStatuses, {
      error: `status must be one of: ${productStatuses.join(", ")}`,
    })
    .default("active"),
  /** Only products at or below their reorder level. */
  lowStock: z
    .enum(["true", "false"], { error: "lowStock must be true or false" })
    .transform((value) => value === "true")
    .optional(),
  sortOrder: z
    .enum(["asc", "desc"], { error: "sortOrder must be asc or desc" })
    .default("asc"),
});

/** Parsed query (defaults applied), as the server sees it. */
export type ProductQuery = z.infer<typeof productQuerySchema>;
/** Query as a client sends it (every field optional). */
export type ProductQueryInput = z.input<typeof productQuerySchema>;
