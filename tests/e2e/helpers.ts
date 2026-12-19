import { expect, Page } from "@playwright/test";
export const email = process.env.NEXTGEN_E2E_EMAIL || "";
export const password = process.env.NEXTGEN_E2E_PASSWORD || "";
export const hasCredentials = Boolean(email && password);
export async function signIn(page: Page, next = "index.html") {
  await page.goto(`/account/auth.html?next=${encodeURIComponent(next)}`);
  await page.getByRole("tab", { name: "Sign in" }).click();
  await page.locator("#login-email").fill(email);
  await page.locator("#login-password").fill(password);
  await page.locator("#login-form button[type=submit]").click();
  await expect(page).not.toHaveURL(/account\/auth\.html/, { timeout: 25_000 });
}
