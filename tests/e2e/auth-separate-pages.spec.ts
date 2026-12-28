import { test, expect } from "@playwright/test";

test("registration starts on its own page and each step has a separate URL", async ({ page }) => {
  await page.goto("/account/auth.html");
  await page.locator("#register-tab").click();
  await expect(page).toHaveURL(/\/account\/register\/$/);
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await expect(page.locator("#full-name")).toBeVisible();
  await expect(page.locator("#register-email")).toBeVisible();

  await page.locator("#register-details-form button[type=submit]").click();
  await expect(page).toHaveURL(/\/account\/register\/password\.html$/);
  await expect(page.locator("#register-password")).toBeVisible();

  await page.goto("/account/register/verify.html");
  await expect(page).toHaveURL(/\/account\/register\/verify\.html$/);
  await expect(page.locator("#verify-code")).toHaveAttribute("maxlength", "8");
});

test("forgot password uses separate email, verification and new-password pages", async ({ page }) => {
  await page.goto("/account/auth.html");
  await page.locator("#login-tab").click();
  await page.locator("#forgot-link").click();
  await expect(page).toHaveURL(/\/account\/forgot-password\/$/);
  await expect(page.locator("#recovery-email")).toBeVisible();

  await page.goto("/account/forgot-password/verify.html");
  await expect(page.locator("#recovery-code")).toHaveAttribute("maxlength", "8");

  await page.goto("/account/forgot-password/new-password.html");
  await expect(page.locator("#new-password")).toBeVisible();
  await expect(page.locator("#confirm-new-password")).toBeVisible();

  await page.goto("/account/forgot-password/success.html");
  await expect(page.getByRole("heading", { name: "Password updated" })).toBeVisible();
});
