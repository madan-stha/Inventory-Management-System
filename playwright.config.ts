import { defineConfig, devices } from "@playwright/test";
import { admin } from "./e2e/accounts";

// Not the dev ports, so the tests can run beside `npm run dev`.
const API_PORT = 8100;
const WEB_PORT = 3100;
const apiUrl = `http://localhost:${API_PORT}`;
const webUrl = `http://localhost:${WEB_PORT}`;

export default defineConfig({
  testDir: "e2e",
  // The tests share one database, and some check totals.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: webUrl, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      // Uses the test database, with only the demo's sample data.
      command: "npm run start:test -w server",
      url: `${apiUrl}/health`,
      env: {
        PORT: String(API_PORT),
        ADMIN_EMAIL: admin.email,
        ADMIN_PASSWORD: admin.password,
        DEMO_MODE: "true",
      },
    },
    {
      // The standalone server, as in client/Dockerfile.
      command: [
        "npm run build -w client",
        "cd client",
        "cp -R public .next/standalone/client/",
        "cp -R .next/static .next/standalone/client/.next/",
        "node .next/standalone/client/server.js",
      ].join(" && "),
      url: webUrl,
      env: { API_URL: apiUrl, PORT: String(WEB_PORT) },
      timeout: 180_000,
    },
  ],
});
