import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";
import { tokens, type ColorToken, type ThemeMode } from "./src/theme/tokens";

// "#1f5c43" -> "31 92 67", so opacity modifiers such as bg-brand/50 work.
const toChannels = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");

const cssVariables = (mode: ThemeMode) => ({
  "color-scheme": mode,
  ...Object.fromEntries(
    Object.entries(tokens[mode]).map(([name, hex]) => [
      `--${name}`,
      toChannels(hex),
    ])
  ),
});

const color = (name: ColorToken) => `rgb(var(--${name}) / <alpha-value>)`;

const semanticColors = Object.fromEntries(
  (Object.keys(tokens.light) as ColorToken[]).map((name) => [name, color(name)])
);

// Screens that still use Tailwind's palette names get the token colours too.
// Remove each entry once nothing uses it.
const legacyScale = (soft: ColorToken, main: ColorToken, strong = main) => ({
  50: color(soft),
  100: color(soft),
  200: color(soft),
  300: color(main),
  400: color(main),
  500: color(main),
  600: color(main),
  700: color(strong),
  800: color(strong),
  900: color(strong),
});
const legacyColors = {
  white: color("surface"),
  gray: {
    50: color("canvas"),
    100: color("sunken"),
    200: color("line"),
    300: color("line"),
    400: color("faint"),
    500: color("muted"),
    600: color("muted"),
    700: color("ink"),
    800: color("ink"),
    900: color("ink"),
  },
  blue: legacyScale("brand-soft", "brand", "brand-strong"),
  indigo: legacyScale("brand-soft", "brand", "brand-strong"),
  green: legacyScale("brand-soft", "brand", "brand-strong"),
  amber: legacyScale("warn-soft", "warn"),
  red: legacyScale("danger-soft", "danger"),
};

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: { ...legacyColors, ...semanticColors },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      spacing: { 58: "14.5rem" },
      borderRadius: { control: "9px", card: "12px", dialog: "14px" },
    },
  },
  plugins: [
    plugin(({ addBase }) =>
      addBase({
        ":root": cssVariables("light"),
        ".dark": cssVariables("dark"),
      })
    ),
  ],
};
export default config;
