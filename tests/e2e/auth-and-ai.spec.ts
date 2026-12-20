import { test, expect } from "@playwright/test";
import { hasCredentials, signIn } from "./helpers";


test.describe("Email OTP registration UI", () => {
  test("registration verification panel accepts a six-digit email code", async ({ page }) => {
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
    await expect(code).toHaveAttribute("pattern", "[0-9]{6}");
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
  test("payment plans, TrxID submission and safe cancellation work for the signed-in user", async ({ page }) => {
    const mockRequests: Array<Record<string, any>> = [];
    const corsHeaders = {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, POST, PATCH, OPTIONS",
      "access-control-allow-headers": "*",
      "content-type": "application/json"
    };
    await page.route("**/rest/v1/payment_requests*", async route => {
      const request = route.request();
      if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: corsHeaders });
      if (request.method() === "GET") return route.fulfill({ status: 200, headers: corsHeaders, body: JSON.stringify(mockRequests) });
      if (request.method() === "POST") {
        const body = request.postDataJSON();
        const payload = Array.isArray(body) ? body[0] : body;
        mockRequests.unshift({ id: "e2e-payment-request", ...payload, status: "created", created_at: new Date().toISOString() });
        return route.fulfill({ status: 201, headers: corsHeaders, body: "[]" });
      }
      if (request.method() === "PATCH") {
        const url = new URL(request.url());
        const id = (url.searchParams.get("id") || "").replace(/^eq\\./, "");
        const row = mockRequests.find(item => item.id === id);
        if (row) Object.assign(row, request.postDataJSON());
        return route.fulfill({ status: 200, headers: corsHeaders, body: JSON.stringify(row ? [{ id: row.id }] : []) });
      }
      return route.continue();
    });
    await signIn(page, "payments");
    await expect(page.locator("#connectionStatus")).toContainText("SUPABASE CONNECTED");
    await expect(page.locator("#plans")).toContainText("NEXTGEN Free");
    await expect(page.locator("#plans")).toContainText("NEXTGEN Pro");
    await expect(page.locator("#plans")).toContainText("NEXTGEN Business");
    await expect(page.locator(".notice")).toContainText("No payment gateway is connected");

    const plan = page.locator("#plans .plan-card").filter({ hasText: "Pro · Monthly" }).first();
    await plan.locator('select[name="provider"]').selectOption("bkash");
    await plan.locator('input[name="trxid"]').fill(`E2E-${Date.now()}-CANCEL`);
    await plan.getByRole("button", { name: /Submit transaction ID/ }).click();
    await expect(plan.locator(".payment-hint").last()).toContainText("Request saved");
    const history = page.locator("#paymentHistory .history-card").filter({ hasText: "PRO MONTHLY · BKASH" }).first();
    await expect(history).toContainText("PENDING VERIFICATION");
    page.once("dialog", dialog => dialog.accept());
    await history.getByRole("button", { name: "Cancel request" }).click();
    await expect(page.locator("#paymentHistory .history-card").filter({ hasText: "PRO MONTHLY · BKASH" }).first()).toContainText("CANCELLED");
  });

  test("User Panel profile, settings, notifications, security and data pages load", async ({ page }) => {
    await signIn(page);
    const pages = [
      { path: "/account/profile.html", heading: "My Profile", selector: "#profile-form" },
      { path: "/account/settings.html", heading: "Account Settings", selector: "#settings-form" },
      { path: "/account/notifications.html", heading: "Notifications", selector: "#notification-form" },
      { path: "/account/security.html", heading: "Security", selector: "#password-form" },
      { path: "/account/data.html", heading: "Data & Account", selector: "#export-data" },
      { path: "/account/subscription.html", heading: "Subscription & Billing", selector: "#current-plan" }
    ] as const;
    for (const item of pages) {
      await page.goto(item.path);
      await expect(page.getByRole("heading", { name: item.heading })).toBeVisible();
      await expect(page.locator(item.selector)).toBeVisible();
    }
  });

  test("Payment Review is protected by the server-side Owner and MFA gate", async ({ page }) => {
    await signIn(page);
    await page.goto("/admin/payments.html");
    const app = page.locator("#app");
    await expect(app).toContainText(/Access unavailable|Payment Review/);
    if (await app.getByRole("heading", { name: "Access unavailable" }).count()) {
      await expect(app).toContainText(/Owner|MFA|access/i);
      await expect(app.getByRole("button", { name: /Approve & activate subscription/i })).toHaveCount(0);
    } else {
      await expect(app.getByRole("heading", { name: "Payment Review" })).toBeVisible();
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