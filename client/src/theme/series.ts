import type { ColorToken } from "./tokens";

/**
 * Colours for categorical series, in order: the largest category gets the
 * first. The dashboard and the expenses page share it so a category reads the
 * same on both.
 */
export const categorySeries: ColorToken[] = [
  "brand",
  "sage",
  "pollen",
  "bloom",
  "slate",
];
