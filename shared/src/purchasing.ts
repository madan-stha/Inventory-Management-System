import { z } from "zod";
import { MAX_QUANTITY, money, note, productId, quantity } from "./fields";
import { paginationQuerySchema } from "./pagination";

// SUPPLIERS

const supplierName = z
  .string({ error: "Name is required" })
  .trim()
  .min(1, "Name is required")
  .max(100, "Name must be 100 characters or fewer");
const supplierEmail = z
  .string({ error: "Email must be text" })
  .trim()
  .max(200, "Email must be 200 characters or fewer")
  .pipe(z.email("Enter a valid email address"));
const supplierPhone = z
  .string({ error: "Phone must be text" })
  .trim()
  .min(1, "Phone can't be empty")
  .max(40, "Phone must be 40 characters or fewer");

/** Add or edit a supplier. An edit replaces every field. */
export const saveSupplierSchema = z.object({
  name: supplierName,
  email: supplierEmail.nullable().default(null),
  phone: supplierPhone.nullable().default(null),
});
export type SaveSupplierInput = z.infer<typeof saveSupplierSchema>;

export interface Supplier {
  supplierId: string;
  name: string;
  email: string | null;
  phone: string | null;
}

/** In the list of suppliers. Archived products aren't counted. */
export interface SupplierSummary extends Supplier {
  productCount: number;
  lowStockCount: number;
}

/** What's needed to decide how much of a product to order. */
export interface SupplierProduct {
  productId: string;
  sku: string;
  name: string;
  imageUrl: string | null;
  stockQuantity: number;
  reorderLevel: number;
  /** Units in orders that were placed but haven't arrived. */
  onOrder: number;
  /** Cost per unit of the latest purchase; null if never bought. */
  lastCost: number | null;
}

export interface SupplierDetail extends Supplier {
  /** Every active product of this supplier, by name. */
  products: SupplierProduct[];
}

/** Still low once everything on order has arrived. */
export const needsOrdering = (
  product: Pick<SupplierProduct, "stockQuantity" | "reorderLevel" | "onOrder">
) => product.stockQuantity + product.onOrder <= product.reorderLevel;

/** Enough to bring the stock to twice the reorder level. */
export const suggestedQuantity = (
  product: Pick<SupplierProduct, "stockQuantity" | "reorderLevel" | "onOrder">
) =>
  Math.max(
    1,
    product.reorderLevel * 2 - product.stockQuantity - product.onOrder
  );

// PURCHASE ORDERS

/** DRAFT -> ORDERED -> RECEIVED. A draft or placed order can be cancelled. */
export const orderStatuses = [
  "DRAFT",
  "ORDERED",
  "RECEIVED",
  "CANCELLED",
] as const;
export type OrderStatus = (typeof orderStatuses)[number];

export const orderStatusLabels: Record<OrderStatus, string> = {
  DRAFT: "Draft",
  ORDERED: "Ordered",
  RECEIVED: "Received",
  CANCELLED: "Cancelled",
};

/** 7 -> "PO-0007" */
export const formatOrderNumber = (number: number) =>
  `PO-${String(number).padStart(4, "0")}`;

const noRepeats = <T>(items: T[], key: (item: T) => string) =>
  new Set(items.map(key)).size === items.length;

/** Create a draft, or replace everything in one. */
export const savePurchaseOrderSchema = z.object({
  supplierId: z
    .string({ error: "Choose a supplier" })
    .trim()
    .min(1, "Choose a supplier"),
  note,
  items: z
    .array(z.object({ productId, quantity, unitCost: money("Unit cost") }), {
      error: "Add at least one product",
    })
    .min(1, "Add at least one product")
    .max(200, "An order can have at most 200 products")
    .refine(
      (items) => noRepeats(items, (item) => item.productId),
      "Each product can only be in the order once"
    ),
});
export type SavePurchaseOrderInput = z.infer<typeof savePurchaseOrderSchema>;

/** What arrived, for every product in the order. 0 when it didn't come. */
export const receivePurchaseOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId,
        quantity: z
          .number({ error: "Quantity must be a number" })
          .int("Quantity must be a whole number")
          .min(0, "Quantity must be 0 or more")
          .max(MAX_QUANTITY, "Quantity is too large"),
      }),
      { error: "List what arrived" }
    )
    .refine(
      (items) => noRepeats(items, (item) => item.productId),
      "Each product can only be listed once"
    )
    .refine(
      (items) => items.some((item) => item.quantity > 0),
      "Nothing arrived? Cancel the order instead"
    ),
});
export type ReceivePurchaseOrderInput = z.infer<
  typeof receivePurchaseOrderSchema
>;

export const purchaseOrderQuerySchema = paginationQuerySchema.extend({
  status: z
    .enum(orderStatuses, {
      error: `status must be one of: ${orderStatuses.join(", ")}`,
    })
    .optional(),
  supplierId: z
    .string({ error: "supplierId must be a single string" })
    .trim()
    .max(100)
    .optional(),
});
export type PurchaseOrderQuery = z.infer<typeof purchaseOrderQuerySchema>;
export type PurchaseOrderQueryInput = z.input<typeof purchaseOrderQuerySchema>;

/** In the list of orders. */
export interface PurchaseOrderSummary {
  orderId: string;
  number: number;
  status: OrderStatus;
  supplier: { supplierId: string; name: string };
  productCount: number;
  /** Cost of what was ordered or, once received, of what arrived. */
  total: number;
  createdAt: string;
  orderedAt: string | null;
  receivedAt: string | null;
  cancelledAt: string | null;
}

export interface PurchaseOrderItem {
  productId: string;
  product: {
    name: string;
    sku: string;
    imageUrl: string | null;
    isArchived: boolean;
  };
  quantity: number;
  unitCost: number;
  /** Null until the order is received. */
  receivedQuantity: number | null;
}

export interface PurchaseOrder extends PurchaseOrderSummary {
  note: string | null;
  createdBy: { userId: string; name: string } | null;
  items: PurchaseOrderItem[];
}
