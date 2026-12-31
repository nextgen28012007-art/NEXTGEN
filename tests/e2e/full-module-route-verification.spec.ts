import { test, expect } from "@playwright/test";

test.describe("Full module route verification", () => {
  test("Tools workspace loads its local utility catalogue", async ({ page }) => {
    const response = await page.goto("/tools/");
    expect(response).not.toBeNull();
    expect(response!.status()).toBeLessThan(400);
    await expect(page.getByRole("heading", { name: "NEXTGEN Tools" })).toBeVisible();
    await expect(page.locator("#toolSearch")).toBeVisible();
    await expect(page.locator("#toolNav")).toBeVisible();
    await expect(page.locator("#toolPanel")).toBeVisible();
    await expect(page.locator("#toolTitle")).toContainText("Word Counter");
  });

  test("Tools catalogue search filters the available utilities", async ({ page }) => {
    await page.goto("/tools/");
    await expect(page.locator("#toolNav button").first()).toBeVisible();
    await page.locator("#toolSearch").fill("Percentage");
    await expect(page.locator("#toolNav button:visible")).toContainText(["Percentage Calculator"]);
    await expect(page.locator("#toolNav button:visible")).toHaveCount(1);
  });

  test("Features page links to all five primary workspaces", async ({ page }) => {
    await page.goto("/features/");
    await expect(page.getByRole("heading", { name: "Features" })).toBeVisible();
    for (const module of ["education", "business", "tools", "design", "developer"]) {
      await expect(page.locator(`a[href="../${module}/"]`)).toBeVisible();
    }
  });

  test("More page exposes the intended AI, Community, account and support sections", async ({ page }) => {
    await page.goto("/more/");
    await expect(page.getByRole("heading", { name: "More", exact: true })).toBeVisible();
    await expect(page.locator("#ai-community")).toContainText("NEXTGEN AI");
    await expect(page.locator("#ai-community")).toContainText("Community");
    await expect(page.locator("#account")).toContainText("Subscription Management");
    await expect(page.locator("#security")).toBeVisible();
    await expect(page.locator("#notifications")).toBeVisible();
    await expect(page.locator("#support")).toBeVisible();
    await expect(page.locator("#switch-account")).toBeVisible();
  });

  test("Profile opens the separate Personal Details page", async ({ page }) => {
    await page.goto("/profile/");
    await expect(page.getByRole("heading", { name: "My Profile" })).toBeVisible();
    await page.getByRole("link", { name: /Personal Details/ }).click();
    await expect(page).toHaveURL(/profile\/personal-details\.html$/);
    await expect(page.getByRole("heading", { name: "Personal Details" })).toBeVisible();
    await expect(page.locator("#personalDetailsForm")).toBeAttached();
    await expect(page.locator("#displayName")).toBeAttached();
  });

  test("User Panel secondary pages expose their primary controls", async ({ page }) => {
    const pages = [
      { path: "/account/help.html", heading: "Help Center", selector: ".content" },
      { path: "/account/activity.html", heading: "Activity History", selector: "#activity-list" },
      { path: "/account/privacy.html", heading: "Privacy Controls", selector: "#privacy-form" },
      { path: "/account/subscription.html", heading: "Subscription & Billing", selector: "#subscription-live" },
      { path: "/account/workspace.html", heading: "My Workspace", selector: "#item-form" }
    ] as const;

    for (const item of pages) {
      const response = await page.goto(item.path);
      expect(response, `No HTTP response for ${item.path}`).not.toBeNull();
      expect(response!.status(), `Unexpected HTTP status for ${item.path}`).toBeLessThan(400);
      await expect(page.getByRole("heading", { name: item.heading })).toBeVisible();
      await expect(page.locator(item.selector)).toBeVisible();
    }
  });

  test("Tools workspace remains usable at a narrow mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/tools/");
    await expect(page.getByRole("heading", { name: "NEXTGEN Tools" })).toBeVisible();
    await expect(page.locator("#toolSearch")).toBeVisible();
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      page: document.documentElement.scrollWidth
    }));
    expect(dimensions.page).toBeLessThanOrEqual(dimensions.viewport + 1);
  });
});
