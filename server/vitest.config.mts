import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    globalSetup: "./test/globalSetup.ts",
    setupFiles: "./test/setup.ts",
    // Every file uses the same database and clears it before each test.
    fileParallelism: false,
  },
});
