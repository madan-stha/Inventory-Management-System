import type { MovementType } from "@inventory/shared";
import type { ColorToken } from "@/theme/tokens";

/** Sales are pink and purchases green everywhere, the dashboard chart included. */
export const movementStyles: Record<
  MovementType,
  { label: string; plural: string; pill: string; text: string; dot: ColorToken }
> = {
  SALE: {
    label: "Sale",
    plural: "Sales",
    pill: "bg-bloom-soft text-bloom",
    text: "text-bloom",
    dot: "bloom",
  },
  PURCHASE: {
    label: "Purchase",
    plural: "Purchases",
    pill: "bg-brand-soft text-brand",
    text: "text-brand",
    dot: "brand",
  },
  ADJUSTMENT: {
    label: "Adjustment",
    plural: "Adjustments",
    pill: "bg-sunken text-muted",
    text: "text-muted",
    dot: "muted",
  },
};
