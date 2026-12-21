/**
 * Colour tokens for both themes. This is the only place colours are defined:
 * tailwind.config.ts turns them into CSS variables and utility classes
 * (bg-surface, text-muted, ...), and muiTheme.ts feeds them to MUI.
 */
export const tokens = {
  light: {
    canvas: "#f5f6f3", // page ground
    surface: "#ffffff", // cards, header
    sunken: "#eef0eb", // image wells, tracks, table headers
    line: "#e1e4dd", // borders and rules
    ink: "#17211c",
    muted: "#5e6b63",
    faint: "#69756d",
    brand: "#1f5c43", // actions, healthy stock
    "brand-strong": "#174733", // hover
    "brand-soft": "#e3efe7",
    "on-brand": "#ffffff",
    bloom: "#b8386f", // sales, counts
    "bloom-soft": "#f8e3ec",
    warn: "#8a590f", // low stock
    "warn-soft": "#fbf0d9",
    danger: "#b5322a", // out of stock, errors
    "danger-soft": "#fbe4e1",
    rail: "#13261d", // sidebar
    // Extra chart series, used after brand and bloom.
    sage: "#7fa98b",
    pollen: "#d9a93a",
    slate: "#6b7a8f",
  },
  dark: {
    canvas: "#0f1512",
    surface: "#161e1a",
    sunken: "#1c2621",
    line: "#27332c",
    ink: "#e6ece8",
    muted: "#9aa8a0",
    faint: "#8a978f",
    brand: "#5fbf8a",
    "brand-strong": "#7fd3a2",
    "brand-soft": "#1b3326",
    "on-brand": "#0b1a12",
    bloom: "#ec6fa3",
    "bloom-soft": "#3a1a28",
    warn: "#e8ac4a",
    "warn-soft": "#33270f",
    danger: "#f07264",
    "danger-soft": "#3b1a17",
    rail: "#0a100d",
    sage: "#4f7d5e",
    pollen: "#c99a32",
    slate: "#7f8da3",
  },
} as const;

export type ThemeMode = keyof typeof tokens;
export type ColorToken = keyof (typeof tokens)["light"];

/** A token as a CSS colour, for SVG and inline styles. Follows the theme. */
export const cssColor = (token: ColorToken) => `rgb(var(--${token}))`;
