import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: "list",
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    // Production server for E2E (built by tests/web-server.mjs): no per-route dev compilation lag/flake.
    command: "node tests/web-server.mjs",
    url: `${BASE_URL}/login`,
    reuseExistingServer: false,
    timeout: 360_000,
    env: {
      DATABASE_URL: "postgresql://karmaq:karmaq@127.0.0.1:5433/karmaq_e2e",
      DATABASE_URL_UNPOOLED: "postgresql://karmaq:karmaq@127.0.0.1:5433/karmaq_e2e",
      AUTH_SECRET: "dev-secret-change-in-production-karmaq",
      AUTH_URL: BASE_URL,
      STRIPE_WEBHOOK_SECRET: "whsec_test_e2e",
    },
  },
});
