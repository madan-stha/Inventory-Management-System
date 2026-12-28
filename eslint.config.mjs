// One ESLint config for the whole monorepo.
// ESLint 9 resolves config from the working directory, so a single root file
// lets `npm run lint` and the pre-commit hook lint every workspace the same way.
import { defineConfig, globalIgnores } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";
import globals from "globals";

const CLIENT_FILES = ["client/**/*.{js,jsx,mjs,ts,tsx,mts,cts}"];

// Scope Next.js's config entries to the client workspace only. Entries with
// no `files` would otherwise apply to every file in the repo.
const scopeToClient = (config) => {
  const isGlobalIgnore = Object.keys(config).every(
    (key) => key === "ignores" || key === "name"
  );
  return {
    ...config,
    ...(!isGlobalIgnore && {
      files: config.files
        ? config.files.map((pattern) => `client/${pattern}`)
        : CLIENT_FILES,
    }),
    ...(config.ignores && {
      ignores: config.ignores.map((pattern) => `client/${pattern}`),
    }),
  };
};

export default defineConfig([
  globalIgnores([
    "**/node_modules/**",
    "**/dist/**",
    "**/coverage/**",
    "playwright-report/**",
    "test-results/**",
    "client/.next/**",
    "client/next-env.d.ts",
    "server/prisma/migrations/**",
  ]),

  // ── client: Next.js + React rules ──────────────────────────────
  ...nextCoreWebVitals.map(scopeToClient),
  {
    files: CLIENT_FILES,
    settings: { next: { rootDir: "client" } },
    rules: {
      // Only relevant to the Pages Router; this app uses the App Router.
      "@next/next/no-html-link-for-pages": "off",
    },
  },

  // ── server, shared, e2e: TypeScript on Node ──────────────────────
  {
    files: [
      "server/**/*.{ts,mts}",
      "shared/**/*.ts",
      "e2e/**/*.ts",
      "playwright.config.ts",
    ],
    extends: [tseslint.configs.recommended],
    languageOptions: { globals: globals.node },
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },

  // ── everywhere ─────────────────────────────────────────────────
  {
    rules: {
      "no-console": ["warn", { allow: ["warn", "error", "info"] }],
    },
  },
  // Must stay last: turns off rules that conflict with Prettier.
  prettier,
]);
