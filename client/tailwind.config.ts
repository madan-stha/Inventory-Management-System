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

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: semanticColors,
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      spacing: { 58: "14.5rem" },
      keyframes: {
        changed: {
          from: {
            backgroundColor: "rgb(var(--brand) / 0.35)",
            boxShadow: "0 0 0 4px rgb(var(--brand) / 0.35)",
          },
        },
      },
      animation: { changed: "changed 2s ease-out" },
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
