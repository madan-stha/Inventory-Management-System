import { randomBytes } from "crypto";

/** e.g. SKU-7F3A9C2E. Collisions are caught by the unique index (409). */
export const generateSku = () =>
  `SKU-${randomBytes(4).toString("hex").toUpperCase()}`;
