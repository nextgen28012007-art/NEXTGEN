import { test, expect } from "@playwright/test";

test.describe("Fresh NEXTGEN User Panel foundation", () => {
  test("new User Panel home route renders the architecture shell", async ({ page }) => {
    const response = await page.goto("/user-panel/");
    expect(response).not.toBeNull();
    expect(response!.status()).toBeLessThan(400);
    await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Home", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Create a post" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Friends" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Features" })).toBeVisible();
    await expect(page.getByRole("link", { name: "More" })).toBeVisible();
    await expect(page.locator("nav")).not.toContainText(/Admin|Owner Panel|Super Admin/i);
  });

  test("new User Panel auth route provides sign-in and registration controls", async ({ page }) => {
    const response = await page.goto("/user-panel/auth.html");
    expect(response).not.toBeNull();
    expect(response!.status()).toBeLessThan(400);
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
    await expect(page.getByLabel("Display name")).toBeVisible();
  });
});
