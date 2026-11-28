import { z } from "zod";

export const createProductSchema = z.object({
  // Optional: the server generates one when omitted.
  productId: z.string().trim().min(1).max(64).optional(),
  name: z
    .string({ error: "Name is required" })
    .trim()
    .min(1, "Name is required")
    .max(200, "Name must be 200 characters or fewer"),
  price: z
    .number({ error: "Price must be a number" })
    .min(0, "Price must be 0 or more")
    .max(1_000_000, "Price must be 1,000,000 or less"),
  stockQuantity: z
    .number({ error: "Stock quantity must be a number" })
    .int("Stock quantity must be a whole number")
    .min(0, "Stock quantity must be 0 or more"),
  rating: z
    .number({ error: "Rating must be a number" })
    .min(0, "Rating must be between 0 and 5")
    .max(5, "Rating must be between 0 and 5")
    .optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;

export const productSortFields = [
  "name",
  "price",
  "rating",
  "stockQuantity",
] as const;

export type ProductSortField = (typeof productSortFields)[number];

export const productQuerySchema = z.object({
  search: z
    .string({ error: "search must be a single string" })
    .trim()
    .max(100, "search must be 100 characters or fewer")
    .optional(),
  // Query-string values arrive as strings, so coerce to numbers.
  page: z.coerce
    .number({ error: "page must be a number" })
    .int("page must be a whole number")
    .min(1, "page must be 1 or more")
    .default(1),
  pageSize: z.coerce
    .number({ error: "pageSize must be a number" })
    .int("pageSize must be a whole number")
    .min(1, "pageSize must be between 1 and 100")
    .max(100, "pageSize must be between 1 and 100")
    .default(20),
  sortBy: z
    .enum(productSortFields, {
      error: `sortBy must be one of: ${productSortFields.join(", ")}`,
    })
    .default("name"),
  sortOrder: z
    .enum(["asc", "desc"], { error: "sortOrder must be asc or desc" })
    .default("asc"),
});

/** Parsed query (defaults applied), as the server sees it. */
export type ProductQuery = z.infer<typeof productQuerySchema>;
/** Query as a client sends it (every field optional). */
export type ProductQueryInput = z.input<typeof productQuerySchema>;
