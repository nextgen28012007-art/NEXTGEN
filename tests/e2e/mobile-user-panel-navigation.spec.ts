import { test, expect } from "@playwright/test";

const routes = [
  "/", "/profile/", "/friends/", "/messaging/", "/more/",
  "/features/", "/community/", "/education/", "/design/", "/business/"
];

for (const route of routes) {
  test(`mobile User Panel navigation is consistent on ${route}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(route, { waitUntil: "domcontentloaded" });
    const nav = page.getByRole("navigation", { name: "Primary navigation" });
    await expect(nav).toBeVisible();
    await expect(nav.locator(".ng-mobile-nav-item")).toHaveCount(5);
    for (const label of ["Home", "Friends", "Create", "Messages", "More"]) {
      await expect(nav.getByRole("link", { name: label }).or(nav.getByRole("button", { name: label }))).toBeVisible();
    }
    const noHorizontalOverflow = await page.evaluate(() =>
      document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(noHorizontalOverflow, `Unexpected horizontal overflow on ${route}`).toBeTruthy();
  });
}

test("mobile Create action opens the Home composer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/friends/", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Create" }).click();
  await expect(page).toHaveURL(/\/#postComposer$/);
});
