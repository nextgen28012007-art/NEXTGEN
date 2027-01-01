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

test("Home opens without a blocking entry splash, skeleton or retry control", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });

  await expect(page.locator(".ng-feed")).toBeVisible();
  await expect(page.locator("#feedList")).toBeVisible();
  await expect(page.locator("#ng-entry")).toHaveCount(0);
  await expect(page.locator("#ng-entry-skeleton")).toHaveCount(0);
  await expect(page.locator("#ng-entry-retry")).toHaveCount(0);
});

test("Home Feed offers gesture-only pull-to-refresh without a retry button", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });

  const indicator = page.locator(".ng-pull-refresh");
  await expect(indicator).toHaveCount(1);
  await expect(indicator).toContainText("Pull down to refresh");
  await expect(page.locator("#ng-entry-retry")).toHaveCount(0);
  await expect(indicator.locator("button")).toHaveCount(0);

  await page.evaluate(() => {
    const touch = (type: string, y: number) => {
      const event = new Event(type, { bubbles: true });
      const point = { clientY: y };
      Object.defineProperty(event, type === "touchend" ? "changedTouches" : "touches", {
        value: [point]
      });
      document.dispatchEvent(event);
    };
    touch("touchstart", 100);
    touch("touchmove", 190);
  });
  await expect(indicator).toHaveClass(/is-pulling/);
  await expect(indicator).toContainText("Release to refresh");

  await page.evaluate(() => {
    const event = new Event("touchend", { bubbles: true });
    Object.defineProperty(event, "changedTouches", { value: [{ clientY: 190 }] });
    document.dispatchEvent(event);
  });
  await expect(indicator).toContainText(/Home Feed updated|Could not refresh feed/, { timeout: 16000 });
  await expect(indicator).not.toHaveClass(/is-refreshing/);
});

test("Community loads the shared NEXTGEN sky-blue visual layer", async ({ page }) => {
  await page.goto("/community/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('link[href="../assets/css/workspace-sky.css?v=2"]')).toHaveCount(1);
  await expect(page.locator("body")).toContainText("NEXTGEN COMMUNITY");
});
