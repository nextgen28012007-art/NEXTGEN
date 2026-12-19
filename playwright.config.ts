import { defineConfig, devices } from "@playwright/test";
const baseURL = process.env.BASE_URL || "http://127.0.0.1:4173";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  timeout: 45_000,
  expect: { timeout: 12_000 },
  use: { baseURL, trace: "retain-on-failure", screenshot: "only-on-failure", video: "retain-on-failure", ...devices["Desktop Chrome"] },
  outputDir: "test-results"
});
