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

  // Wait for either a successful redirect or the real Supabase error message.
  await expect.poll(async () => {
    if (!/account\\/auth\\.html/.test(page.url())) return "redirected";
    const message = (await page.locator("#auth-message").textContent())?.trim() || "";
    const buttonText = (await page.locator("#login-form button[type=submit]").textContent())?.trim() || "";
    if (buttonText === "Signing in…") return "pending";
    if (message && !message.startsWith("Authentication is provided by Supabase.")) return message;
    return "pending";
  }, { timeout: 25_000 }).not.toBe("pending").catch(async error => {
    const message = (await page.locator("#auth-message").textContent())?.trim() || "No Supabase message was displayed.";
    throw new Error(`NEXTGEN E2E sign-in did not complete. Supabase/browser message: ${message}`, { cause: error });
  });

  await expect(page).not.toHaveURL(/account\\/auth\\.html/, { timeout: 1_000 }).catch(async () => {
    const message = (await page.locator("#auth-message").textContent())?.trim() || "No Supabase message was displayed.";
    throw new Error(`NEXTGEN E2E sign-in was rejected. Supabase message: ${message}`);
  });
}
