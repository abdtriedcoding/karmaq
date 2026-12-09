import { defineConfig, devices } from "@playwright/test";

// Local fast-loop config: no webServer (start the dev server yourself against
// the Docker E2E Postgres, see tests/web-server.mjs for the URL), no production
// build. The default playwright.config.ts remains the authoritative CI/prod run.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 150_000,
  expect: { timeout: 15_000 },
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
