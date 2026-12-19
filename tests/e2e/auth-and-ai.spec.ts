import { test, expect } from "@playwright/test";
import { hasCredentials, signIn } from "./helpers";
test.describe("Authenticated account and AI chat", () => {
  test.skip(!hasCredentials, "Set NEXTGEN_E2E_EMAIL and NEXTGEN_E2E_PASSWORD to run authenticated E2E.");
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
      await expect(app.getByText(/community\.moderate permission/i)).toBeVisible();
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
  test("payment plans and payment history load for the signed-in user", async ({ page }) => {
    await signIn(page, "payments");
    await expect(page.locator("#connectionStatus")).toContainText("SUPABASE CONNECTED");
    await expect(page.locator("#plans")).toContainText("NEXTGEN Free");
    await expect(page.locator("#plans")).toContainText("NEXTGEN Pro");
    await expect(page.locator("#plans")).toContainText("NEXTGEN Business");
    await expect(page.locator(".notice")).toContainText("No payment gateway is connected");
  });
});
