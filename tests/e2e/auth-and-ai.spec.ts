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
  test("community moderation route enforces its server-side permission gate", async ({ page }) => {
    await signIn(page, "community-moderation");
    await expect(page).toHaveURL(/admin\/community-moderation\.html$/);
    const app = page.locator("#app");
    await expect(app).toContainText(/Access denied|Report Review Queue/);
    if (await app.getByRole("heading", { name: "Access denied" }).count()) {
      await expect(app.getByText(/This account is not authorized for platform community moderation/i)).toBeVisible();
      await expect(app.getByRole("button", { name: /Start review|Mark actioned|Dismiss report/i })).toHaveCount(0);
    } else {
      await expect(app.getByText("SERVER-ENFORCED ACCESS")).toBeVisible();
      await expect(app.getByRole("heading", { name: "Report Review Queue" })).toBeVisible();
    }
  });
  test("AI chat saves, reloads and deletes a cloud conversation", async ({ page }) => {
    const marker = `E2E chat ${Date.now()}`;
    // Keep this browser test deterministic: exercise chat UI + cloud conversation
    // persistence without depending on a paid external AI provider or CI secrets.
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
    await expect(page.locator("#promptInput")).toHaveAttribute("maxlength", "8000");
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
  test("community post content renders markup-like text without creating HTML elements", async ({ page }) => {
    const marker = `NXG-XSS-CHECK-${Date.now()}`;
    const harmlessMarkup = `<b>${marker}</b>`;
    await signIn(page);
    await page.goto("/community/");
    await page.locator("#postText").fill(harmlessMarkup);
    await page.locator("#publish").click();
    const post = page.locator("article.post").filter({ hasText: marker });
    await expect(post).toBeVisible();
    await expect(post.locator("p")).toHaveText(harmlessMarkup);
    await expect(post.locator("p b, p img, p script")).toHaveCount(0);
    page.once("dialog", dialog => dialog.accept());
    await post.getByRole("button", { name: "Delete" }).click();
    await expect(post).toHaveCount(0);
  });

  test("payment plans and payment history load for the signed-in user", async ({ page }) => {
    await signIn(page, "payments");
    await expect(page.locator("#connectionStatus")).toContainText("SUPABASE CONNECTED");
    const plans = page.locator("#plans");
    // The catalog intentionally displays shortened plan names and separate billing terms.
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

  test("Owner dashboard is protected by the server-side Owner check", async ({ page }) => {
    await signIn(page);
    await page.goto("/admin/");
    const app = page.locator("#app");
    await expect(app).toContainText(/Owner access denied|Authenticator verification required|OWNER CONTROL CENTER/);
    if (await app.getByRole("heading", { name: "Owner access denied" }).count()) {
      await expect(app.getByText(/Owner access required/i)).toBeVisible();
      await expect(app.getByRole("heading", { name: "Account directory" })).toHaveCount(0);
    } else if (await app.getByRole("heading", { name: "Authenticator verification required" }).count()) {
      await expect(app.getByText(/MFA verification required for Owner console/i)).toBeVisible();
      await expect(app.getByRole("link", { name: /Open Security settings/i })).toBeVisible();
    } else {
      await expect(app.getByRole("heading", { name: "Welcome, Owner" })).toBeVisible();
      await expect(app.getByText("OWNER VERIFIED · LIVE DATABASE")).toBeVisible();
    }
  });

  test("Role Management is protected by the server-side Owner check", async ({ page }) => {
    await signIn(page);
    await page.goto("/admin/roles.html");
    const app = page.locator("#app");
    await expect(app).toContainText(/Access denied|Authenticator verification required|Role & Permission Management/);
    if (await app.getByRole("heading", { name: "Access denied" }).count()) {
      await expect(app.getByRole("heading", { name: "Role & Permission Management" })).toHaveCount(0);
      await expect(app.getByRole("button", { name: "Apply role change" })).toHaveCount(0);
    } else if (await app.getByRole("heading", { name: "Authenticator verification required" }).count()) {
      await expect(app.getByText(/MFA verification required for Owner console/i)).toBeVisible();
      await expect(app.getByRole("link", { name: /Open Security settings/i })).toBeVisible();
      await expect(app.getByRole("heading", { name: "Role & Permission Management" })).toHaveCount(0);
      await expect(app.getByRole("button", { name: "Apply role change" })).toHaveCount(0);
    } else {
      await expect(app.getByText("SERVER-ENFORCED CONTROLS")).toBeVisible();
      await expect(app.getByRole("heading", { name: "Role & Permission Management" })).toBeVisible();
    }
  });

});