import { test, expect } from "@playwright/test";

test("registration starts on its own page and each step has a separate URL", async ({ page }) => {
  await page.goto("/account/auth.html");
  await page.locator("#register-tab").click();
  await expect(page).toHaveURL(/\/account\/register\/$/);
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await expect(page.locator("#full-name")).toBeVisible();
  await expect(page.locator("#register-email")).toBeVisible();
  await expect(page.getByRole("button", { name: /Next/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Back/ })).toBeVisible();

  await page.locator("#full-name").fill("Test Member");
  await page.locator("#register-email").fill("auth-pages-test@example.com");
  await page.locator(".terms-check input").check();
  await page.locator("#register-details-form button[type=submit]").click();
  await expect(page).toHaveURL(/\/account\/register\/password\.html$/);
  await expect(page.locator("#register-password")).toBeVisible();
  await expect(page.getByRole("button", { name: /Create Account/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Back/ })).toBeVisible();

  await page.addInitScript(() => sessionStorage.setItem("nextgen.auth.flow.v1", JSON.stringify({fullName:"Test Member",email:"auth-pages-test@example.com"})));
  await page.goto("/account/register/verify.html");
  await expect(page).toHaveURL(/\/account\/register\/verify\.html$/);
  await expect(page.locator("#verify-code")).toHaveAttribute("maxlength", "8");
  await expect(page.getByRole("button", { name: /Next/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Back/ })).toBeVisible();
});

test("forgot password uses separate email, verification and new-password pages", async ({ page }) => {
  await page.goto("/account/auth.html");
  await page.locator("#login-tab").click();
  await page.locator("#forgot-link").click();
  await expect(page).toHaveURL(/\/account\/forgot-password\/$/);
  await expect(page.locator("#recovery-email")).toBeVisible();
  await expect(page.getByRole("button", { name: /Next/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Back/ })).toBeVisible();

  await page.addInitScript(() => sessionStorage.setItem("nextgen.auth.flow.v1", JSON.stringify({recoveryEmail:"auth-pages-test@example.com"})));
  await page.goto("/account/forgot-password/verify.html");
  await expect(page.locator("#recovery-code")).toHaveAttribute("maxlength", "8");
  await expect(page.getByRole("button", { name: /Next/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Back/ })).toBeVisible();

  await page.goto("/account/forgot-password/new-password.html");
  await expect(page.locator("#new-password")).toBeVisible();
  await expect(page.locator("#confirm-new-password")).toBeVisible();
  await expect(page.getByRole("button", { name: /Update Password/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Back/ })).toBeVisible();

  await page.goto("/account/forgot-password/success.html");
  await expect(page.getByRole("heading", { name: "Password updated" })).toBeVisible();
});

test("login accepts an email or phone identifier while registration remains email-only", async ({ page }) => {
  await page.goto("/account/auth.html");
  const identifier = page.locator("#login-email");
  await expect(identifier).toHaveAttribute("type", "text");
  await expect(identifier).toHaveAttribute("autocomplete", "username");
  await expect(page.getByText(/Phone login does not use SMS OTP/)).toBeVisible();

  await page.locator("#register-tab").click();
  await expect(page).toHaveURL(/\/account\/register\/$/);
  await expect(page.locator("#register-email")).toHaveAttribute("type", "email");
  await expect(page.locator("#register-phone")).toHaveCount(0);
});