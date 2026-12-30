// Field rules shared by the stock and purchasing schemas. Not exported from
// the package.
import { z } from "zod";

export const MAX_QUANTITY = 1_000_000;
const MAX_MONEY = 1_000_000;

export const productId = z
  .string({ error: "productId is required" })
  .trim()
  .min(1, "productId is required");

export const quantity = z
  .number({ error: "Quantity must be a number" })
  .int("Quantity must be a whole number")
  .min(1, "Quantity must be at least 1")
  .max(
    MAX_QUANTITY,
    `Quantity must be ${MAX_QUANTITY.toLocaleString("en-US")} or less`
  );

export const money = (label: string) =>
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

export const note = z
  .string()
  .trim()
  .max(500, "Note must be 500 characters or fewer")
  .optional();
