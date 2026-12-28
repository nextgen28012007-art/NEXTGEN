import { test, expect } from "@playwright/test";

test("registration starts on its own page and each step has a separate URL", async ({ page }) => {
  await page.goto("/account/auth.html");
  await page.locator("#register-tab").click();
  await expect(page).toHaveURL(/\/account\/register\/$/);
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await expect(page.locator("#full-name")).toBeVisible();
  await expect(page.locator("#register-email")).toBeVisible();
  await expect(page.getByRole("button", { name: /Next/ })).toBeVisible();
  await expect(page.locator(".step-actions .step-back")).toBeVisible();

  await page.locator("#full-name").fill("Test Member");
  await page.locator("#register-email").fill("auth-pages-test@example.com");
  await page.locator(".terms-check input").check();
  await page.locator("#register-details-form button[type=submit]").click();
  await expect(page).toHaveURL(/\/account\/register\/password\.html$/);
  await expect(page.locator("#register-password")).toBeVisible();
  await expect(page.getByRole("button", { name: /Create Account/ })).toBeVisible();
  await expect(page.locator(".step-actions .step-back")).toBeVisible();

  await page.addInitScript(() => sessionStorage.setItem("nextgen.auth.flow.v1", JSON.stringify({fullName:"Test Member",email:"auth-pages-test@example.com"})));
  await page.goto("/account/register/verify.html");
  await expect(page).toHaveURL(/\/account\/register\/verify\.html$/);
  await expect(page.locator("#verify-code")).toHaveAttribute("maxlength", "8");
  await expect(page.getByRole("button", { name: /Next/ })).toBeVisible();
  await expect(page.locator(".step-actions .step-back")).toBeVisible();
});

test("forgot password uses separate email, verification and new-password pages", async ({ page }) => {
  await page.goto("/account/auth.html");
  await page.locator("#login-tab").click();
  await page.locator("#forgot-link").click();
  await expect(page).toHaveURL(/\/account\/forgot-password\/$/);
  await expect(page.locator("#recovery-email")).toBeVisible();
  await expect(page.getByRole("button", { name: /Next/ })).toBeVisible();
  await expect(page.locator(".step-actions .step-back")).toBeVisible();

  await page.addInitScript(() => sessionStorage.setItem("nextgen.auth.flow.v1", JSON.stringify({recoveryEmail:"auth-pages-test@example.com"})));
  await page.goto("/account/forgot-password/verify.html");
  await expect(page.locator("#recovery-code")).toHaveAttribute("maxlength", "8");
  await expect(page.getByRole("button", { name: /Next/ })).toBeVisible();
  await expect(page.locator(".step-actions .step-back")).toBeVisible();

  await page.goto("/account/forgot-password/new-password.html");
  await expect(page.locator("#new-password")).toBeVisible();
  await expect(page.locator("#confirm-new-password")).toBeVisible();
  await expect(page.getByRole("button", { name: /Update Password/ })).toBeVisible();
  await expect(page.locator(".step-actions .step-back")).toBeVisible();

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

test("Personal Details has a separate name-change preview and 55-day cooldown", async ({ page }) => {
  const htmlResponse = await page.request.get("/account/profile.html");
  expect(htmlResponse.ok()).toBeTruthy();
  const html = await htmlResponse.text();
  expect(html).toContain('href="name-change.html"');
  expect(html).toContain('id="display-name" required minlength="2" maxlength="40" readonly');

  const namePageResponse = await page.request.get("/account/name-change.html");
  expect(namePageResponse.ok()).toBeTruthy();
  const namePage = await namePageResponse.text();
  expect(namePage).toContain('id="name-change-form"');
  expect(namePage).toContain('id="preview-name"');
  expect(namePage).toContain('id="confirm-name-change"');
  expect(namePage).toContain("once every 55 days");
  expect(namePage).toContain("Confirm only if the new name is correct");

  const scriptResponse = await page.request.get("/account/name-change.js");
  expect(scriptResponse.ok()).toBeTruthy();
  const script = await scriptResponse.text();
  expect(script).toContain("55*24*60*60*1000");
  expect(script).toContain("display_name_changed_at");

  const migrationResponse = await page.request.get("/supabase/migrations/20261228183000_user_display_name_change_cooldown.sql");
  expect(migrationResponse.ok()).toBeTruthy();
  const migration = await migrationResponse.text();
  expect(migration).toContain("interval '55 days'");
  expect(migration).toContain("private.user_name_change_history");
  expect(migration).toContain("user_profiles_enforce_display_name_cooldown");
  expect(migration).toContain("before update on public.user_profiles");
});

test("email OTP validation accepts exactly eight digits", async ({ page }) => {
  const response = await page.request.get("/account/auth-flow.js");
  expect(response.ok()).toBeTruthy();
  const script = await response.text();
  expect(script).toContain(String.raw\`/^\\d{8}$/\`);
  expect(script).not.toContain(String.raw\`/^\\\\d{8}$/\`);
  expect(new RegExp("^\\\\d{8}$").test("12345678")).toBeTruthy();
  expect(new RegExp("^\\\\d{8}$").test("1234567")).toBeFalsy();
  expect(new RegExp("^\\\\d{8}$").test("123456789")).toBeFalsy();
});

