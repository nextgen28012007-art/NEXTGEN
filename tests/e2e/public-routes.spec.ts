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


test("Home startup shows the official NEXTGEN splash and exits after feed readiness", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const splash = page.locator("#ng-entry");
  await expect(splash).toBeVisible();
  await expect(splash.locator("img")).toHaveAttribute("src", "assets/brand/nextgen-logo.svg");
  await expect(page.locator("#ng-entry-skeleton")).toHaveAttribute("aria-hidden", "true");
  await page.evaluate(() => window.dispatchEvent(new Event("nextgen:home-ready")));
  await expect(splash).toBeHidden({ timeout: 3500 });
});

test("Community loads the shared NEXTGEN sky-blue visual layer", async ({ page }) => {
  await page.goto("/community/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('link[href="../assets/css/workspace-sky.css?v=2"]')).toHaveCount(1);
  await expect(page.locator("body")).toContainText("NEXTGEN COMMUNITY");
});
