import { Prisma } from "@prisma/client";

/**
 * Express JSON replacer. Money is stored as exact DECIMAL(12,2) in Postgres;
 * Prisma returns it as a Decimal object, which would otherwise serialise as a
 * string. Values up to 12 digits with 2 decimals are exactly representable
 * as JS numbers to the cent, so the API sends plain numbers.
 *
 * JSON.stringify calls toJSON() before the replacer, so a Decimal has already
 * become a string in `value`; inspect the original on the holder (`this`).
 */
export function jsonReplacer(
  this: Record<string, unknown>,
  key: string,
  value: unknown
): unknown {
  const original = this[key];
  if (Prisma.Decimal.isDecimal(original)) return original.toNumber();
  if (typeof value === "bigint") return Number(value);
  return value;
}
