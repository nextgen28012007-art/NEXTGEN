import { test, expect } from "@playwright/test";

test.describe("Fresh NEXTGEN User Panel", () => {
  test("home route contains the architecture shell without staff panels", async ({ request }) => {
    const response = await request.get("/user-panel/");
    expect(response.status()).toBeLessThan(400);
    const html = await response.text();
    expect(html).toContain('aria-label="Main navigation"');
    expect(html).toContain("<h1>Home</h1>");
    expect(html).toContain("Create a post");
    expect(html).toContain('href="./friends/"');
    expect(html).toContain('href="./profile/"');
    expect(html).toContain('href="./features/"');
    expect(html).toContain('href="./more/"');
    expect(html).not.toMatch(/Admin Panel|Owner Panel|Super Admin/);
  });

  test("auth route provides sign-in and registration controls", async ({ page }) => {
    const response = await page.goto("/user-panel/auth.html");
    expect(response).not.toBeNull();
    expect(response!.status()).toBeLessThan(400);
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    await expect(page.locator("#login-form").getByRole("button", { name: "Sign in" })).toBeVisible();
    await page.locator("#show-register").click();
    await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
    await expect(page.getByLabel("Display name")).toBeVisible();
  });

  test("profile, friends, messaging and notifications routes are real pages", async ({ request }) => {
    for (const route of ["profile/", "friends/", "messaging/", "notifications/"]) {
      const response = await request.get("/user-panel/" + route);
      expect(response.status(), route).toBeLessThan(400);
      const html = await response.text();
      expect(html, route).toContain("<!doctype html>");
    }
  });

  test("social pages do not expose staff panel navigation", async ({ request }) => {
    for (const route of ["profile/", "friends/", "messaging/", "notifications/"]) {
      const response = await request.get("/user-panel/" + route);
      const html = await response.text();
      expect(html, route).not.toMatch(/Admin Panel|Owner Panel|Super Admin|Moderator Panel/);
    }
  });
});
