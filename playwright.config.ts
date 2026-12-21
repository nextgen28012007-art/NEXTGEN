import { defineConfig, devices } from "@playwright/test";
const baseURL = process.env.BASE_URL || "http://127.0.0.1:4173";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [["line"], ["html", { open: "never" }], ["json", { outputFile: process.env.PLAYWRIGHT_JSON_OUTPUT || "test-results/results.json" }]] : "list",
  timeout: 45_000,
  expect: { timeout: 12_000 },
  use: { baseURL, trace: process.env.CI ? "retain-on-failure" : "off", screenshot: "only-on-failure", video: "off", ...devices["Desktop Chrome"] },
  outputDir: process.env.PLAYWRIGHT_OUTPUT_DIR || "test-results"
});
