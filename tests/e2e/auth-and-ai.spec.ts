import { test, expect } from "@playwright/test";
import { hasCredentials, signIn } from "./helpers";


test.describe("Email OTP registration UI", () => {
  test("registration verification panel accepts a eight-digit email code", async ({ page }) => {
    await page.goto("/account/auth.html");
    await page.waitForFunction(
      () => ["ready", "error"].includes(document.documentElement.dataset.authBoot || ""),
      null,
      { timeout: 15000 }
    );
    await expect(page.locator("#verify-otp-panel")).toBeAttached();
    const code = page.locator("#verify-otp-code");
    await expect(code).toHaveAttribute("inputmode", "numeric");
    await expect(code).toHaveAttribute("autocomplete", "one-time-code");
    await expect(code).toHaveAttribute("pattern", "[0-9]{8}");
    await expect(page.locator("#resend-otp")).toBeAttached();
  });
});

test.describe("Authenticated account and AI chat", () => {
  test.skip(!hasCredentials, "Set NEXTGEN_E2E_EMAIL and NEXTGEN_E2E_PASSWORD to run authenticated E2E.");
  test("shared sign-in page includes an authenticator challenge form", async ({ page }) => {
    await page.goto("/account/auth.html");
    await page.waitForFunction(
      () => ["ready", "error"].includes(document.documentElement.dataset.authBoot || ""),
      null,
      { timeout: 15000 }
    );
    await expect(page.locator("#mfa-form")).toBeAttached();
    const authenticatorCode = page.locator("#mfa-code");
    await expect(authenticatorCode).toHaveAttribute("inputmode", "numeric");
    await expect(authenticatorCode).toHaveAttribute("pattern", "[0-9]{6}");
    await expect(authenticatorCode).toHaveAttribute("minlength", "6");
    await expect(authenticatorCode).toHaveAttribute("maxlength", "6");
    await expect(page.locator("#mfa-panel")).toBeHidden();
  });

  test("sign-in opens the User Panel", async ({ page }) => {
    await signIn(page);
    await expect(page.locator("#welcome-email")).toContainText("@");
    await expect(page.getByRole("heading", { name: /Welcome,/ })).toBeVisible();
  });

  test("AI chat saves, reloads and deletes a cloud conversation", async ({ page }) => {
    const marker = `E2E chat ${Date.now()}`;
    await page.route("**/functions/v1/nextgen-ai-chat", async route => {
      if (route.request().method() !== "POST") return route.continue();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ answer: "E2E mocked AI response" })
      });
    });
    await signIn(page, "ai");
    await expect(page.locator(".status-pill")).toContainText("Supabase cloud sync");
    await page.locator("#promptInput").fill(marker);
    await page.locator("#sendButton").click();
    await expect(page.locator("#messages")).toContainText(marker);
    await expect(page.locator("#messages")).toContainText("E2E mocked AI response");
    await expect(page.locator("#historyList")).toContainText(marker);
    await page.reload();
    const savedChat = page.locator("#historyList").getByRole("button", { name: new RegExp(marker) });
    await expect(savedChat).toBeVisible();
    await savedChat.click();
    await expect(page.locator("#messages")).toContainText(marker);
    await page.getByRole("button", { name: /Delete current cloud chat/ }).click();
    await expect(page.locator("#historyList")).not.toContainText(marker);
  });

  test("payment plans and payment history load for the signed-in user", async ({ page }) => {
    await signIn(page, "payments");
    await expect(page.locator("#connectionStatus")).toContainText("SUPABASE CONNECTED");
    const plans = page.locator("#plans");
    await expect(plans).toContainText("Free");
    await expect(plans).toContainText("Pro · Monthly");
    await expect(plans).toContainText("Business · Monthly");
    await expect(plans).toContainText("Pro · 6 Months");
    await expect(plans).toContainText("Business · Yearly");
    await expect(page.locator(".notice")).toContainText("manual review process, not an automated payment gateway");
  });

  test("User Panel profile, settings, notifications, security and data pages load", async ({ page }) => {
    await signIn(page);
    const pages = [
      { path: "/account/profile.html", heading: "My Profile", selector: "#profile-form" },
      { path: "/account/settings.html", heading: "Account Settings", selector: "#settings-form" },
      { path: "/account/notifications.html", heading: "Notifications", selector: "#notification-form" },
      { path: "/account/security.html", heading: "Security", selector: "#password-form" },
      { path: "/account/data.html", heading: "Data & Account", selector: "#export-data" }
    ] as const;
    for (const item of pages) {
      await page.goto(item.path);
      await expect(page.getByRole("heading", { name: item.heading })).toBeVisible();
      await expect(page.locator(item.selector)).toBeVisible();
    }
  });
});
