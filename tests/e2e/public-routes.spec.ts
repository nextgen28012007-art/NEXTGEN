import { test, expect } from "@playwright/test";

const routes = [
  ["/", "NEXTGEN"],
  ["/account/auth.html", "Your NEXTGEN journey starts here."],
  ["/admin/community-moderation.html", "Community Moderation"]
] as const;

for (const [route, expected] of routes) {
  test(`public page responds: ${route}`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response, `No HTTP response for ${route}`).not.toBeNull();
    expect(response!.status()).toBeLessThan(400);
    await expect(page.locator("body")).toContainText(expected);
  });
}


test("Home startup shows the official NEXTGEN splash and exits only after feed readiness", async ({ page }) => {
  await page.route("**/assets/js/home-feed.js*", route => route.fulfill({ status: 200, contentType: "text/javascript", body: "// Controlled feed stub: the test dispatches readiness after observing the skeleton." }));
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const splash = page.locator("#ng-entry");
  const skeleton = page.locator("#ng-entry-skeleton");
  await expect(splash).toBeVisible();
  await expect(splash.locator("img")).toHaveAttribute("src", "assets/brand/nextgen-logo.svg");
  await expect(skeleton).toHaveAttribute("aria-hidden", "true");
  await expect(skeleton).toBeVisible({ timeout: 2500 });
  await page.evaluate(() => window.dispatchEvent(new Event("nextgen:home-ready")));
  await expect(splash).toBeHidden({ timeout: 3500 });
  await expect(skeleton).toBeHidden({ timeout: 1500 });
});

test("Home startup keeps a visible retry screen when required feed data fails", async ({ page }) => {
  await page.route("**/assets/js/home-feed.js*", (route) => route.fulfill({
    status: 200,
    contentType: "text/javascript",
    body: 'window.dispatchEvent(new Event("nextgen:home-error"));'
  }));
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const skeleton = page.locator("#ng-entry-skeleton");
  await expect(skeleton).toBeVisible({ timeout: 3000 });
  await expect(page.locator("#ng-entry-retry")).toBeVisible();
  await expect(skeleton).toHaveAttribute("aria-hidden", "false");
  await page.waitForTimeout(2000);
  await expect(skeleton).toBeVisible();
  await expect(page.locator("#ng-entry-retry")).toBeVisible();
});

test("Community loads the shared NEXTGEN sky-blue visual layer", async ({ page }) => {
  await page.goto("/community/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('link[href="../assets/css/workspace-sky.css?v=2"]')).toHaveCount(1);
  await expect(page.locator("body")).toContainText("NEXTGEN COMMUNITY");
});
