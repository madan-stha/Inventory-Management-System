import { z } from "zod";
import { paginationQuerySchema } from "./pagination";

const MAX_QUANTITY = 1_000_000;
const MAX_MONEY = 1_000_000;

const productId = z
  .string({ error: "productId is required" })
  .trim()
  .min(1, "productId is required");

const quantity = z
  .number({ error: "Quantity must be a number" })
  .int("Quantity must be a whole number")
  .min(1, "Quantity must be at least 1")
  .max(
    MAX_QUANTITY,
    `Quantity must be ${MAX_QUANTITY.toLocaleString("en-US")} or less`
  );

const money = (label: string) =>
  z
    .number({ error: `${label} must be a number` })
    .min(0, `${label} must be 0 or more`)
    .max(
      MAX_MONEY,
      `${label} must be ${MAX_MONEY.toLocaleString("en-US")} or less`
    )
    // Money is stored to the cent.
    .refine(
      (value) => Math.abs(Math.round(value * 100) - value * 100) < 1e-6,
      `${label} can have at most 2 decimal places`
    );

const note = z
  .string()
  .trim()
  .max(500, "Note must be 500 characters or fewer")
  .optional();

/** Record a sale: stock goes down by `quantity`. */
export const recordSaleSchema = z.object({
  productId,
  quantity,
  // Defaults to the product's current price when omitted.
  unitPrice: money("Unit price").optional(),
  note,
});
export type RecordSaleInput = z.infer<typeof recordSaleSchema>;

/** Record a purchase (stock received): stock goes up by `quantity`. */
export const recordPurchaseSchema = z.object({
  productId,
  quantity,
  unitCost: money("Unit cost"),
  note,
});
export type RecordPurchaseInput = z.infer<typeof recordPurchaseSchema>;

export const adjustmentReasons = [
  "COUNT_CORRECTION",
  "CUSTOMER_RETURN",
  "DAMAGED",
  "LOST",
  "OTHER",
] as const;
export type AdjustmentReason = (typeof adjustmentReasons)[number];

export const adjustmentReasonLabels: Record<AdjustmentReason, string> = {
  COUNT_CORRECTION: "Stock count correction",
  CUSTOMER_RETURN: "Customer return",
  DAMAGED: "Damaged",
  LOST: "Lost or stolen",
  OTHER: "Other",
};

/** Manual stock change, positive or negative, with a reason. */
/** Labels for every movement reason, including ones the system records. */
export const movementReasonLabels: Record<string, string> = {
  ...adjustmentReasonLabels,
  OPENING_STOCK: "Opening stock",
};

export const stockAdjustmentSchema = z
  .object({
    productId,
    quantityChange: z
      .number({ error: "Quantity change must be a number" })
      .int("Quantity change must be a whole number")
      .min(-MAX_QUANTITY, "Quantity change is too large")
      .max(MAX_QUANTITY, "Quantity change is too large")
      .refine((value) => value !== 0, "Quantity change cannot be 0"),
    reason: z.enum(adjustmentReasons, {
      error: `Reason must be one of: ${adjustmentReasons.join(", ")}`,
    }),
    note,
  })
  .refine((value) => value.reason !== "OTHER" || Boolean(value.note), {
    message: "Add a note explaining the adjustment",
    path: ["note"],
  });
export type StockAdjustmentInput = z.infer<typeof stockAdjustmentSchema>;

export const movementTypes = ["SALE", "PURCHASE", "ADJUSTMENT"] as const;
export type MovementType = (typeof movementTypes)[number];

export const movementQuerySchema = paginationQuerySchema.extend({
  type: z
    .enum(movementTypes, {
      error: `type must be one of: ${movementTypes.join(", ")}`,
    })
    .optional(),
});
export type MovementQuery = z.infer<typeof movementQuerySchema>;
export type MovementQueryInput = z.input<typeof movementQuerySchema>;

/** A stock movement as the API returns it. */
export interface StockMovement {
  movementId: string;
  productId: string;
  type: MovementType;
  quantityChange: number;
  stockAfter: number;
  reason: AdjustmentReason | null;
  note: string | null;
  /** Null for the sample data and for users who no longer exist. */
  performedBy: { userId: string; name: string } | null;
  createdAt: string;
  /** Sales: price per unit. Purchases: cost per unit. Otherwise null. */
  unitAmount: number | null;
  /** Sales: total amount. Purchases: total cost. Otherwise null. */
  totalAmount: number | null;
}
