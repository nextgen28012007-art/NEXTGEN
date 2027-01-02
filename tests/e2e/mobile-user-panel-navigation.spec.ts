import { test, expect } from "@playwright/test";

const routes = [
  "/", "/profile/", "/friends/", "/messaging/", "/more/",
  "/features/", "/community/", "/education/", "/design/", "/search/", "/about/"
];

for (const route of routes) {
  test(`mobile User Panel navigation is consistent on ${route}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(route, { waitUntil: "domcontentloaded" });
    const nav = page.getByRole("navigation", { name: "Primary navigation" });
    await expect(nav).toBeVisible();
    await expect(nav.locator(".ng-mobile-nav-item")).toHaveCount(5);
    for (const label of ["Home", "Friends", "Messages", "Notifications", "Profile"]) {
      await expect(nav.getByRole("link", { name: label })).toBeVisible();
    }
    await expect(page.getByRole("link", { name: "Search" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Menu" })).toBeVisible();
    const noHorizontalOverflow = await page.evaluate(() =>
      document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(noHorizontalOverflow, `Unexpected horizontal overflow on ${route}`).toBeTruthy();
  });
}

test("mobile primary navigation is fixed at the top, not the bottom", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/friends/", { waitUntil: "domcontentloaded" });
  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  await expect(nav).toBeVisible();
  const geometry = await nav.evaluate((element) => {
    const style = getComputedStyle(element);
    return { position: style.position, top: style.top, bottom: style.bottom };
  });
  expect(geometry.position).toBe("fixed");
  expect(geometry.top).toBe("58px");
  expect(geometry.bottom).toBe("auto");
});

test("top Search and three-line Menu open their intended destinations", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("link", { name: "Search" })).toHaveAttribute("href", "/search/");
  await expect(page.getByRole("link", { name: "Menu" })).toHaveAttribute("href", "/more/");
});

test("primary navigation exposes no Create, Reels or Marketplace shortcuts", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  await expect(nav.getByRole("link", { name: "Create" })).toHaveCount(0);
  await expect(nav.getByRole("link", { name: "More" })).toHaveCount(0);
  await expect(nav.getByRole("link", { name: "Reels" })).toHaveCount(0);
  await expect(nav.getByRole("link", { name: "Marketplace" })).toHaveCount(0);
});

test("More destinations open real routes and unfinished modules are clearly gated", async ({ page }) => {
  for (const [route, heading] of [
    ["/reels/", "Reels"],
    ["/marketplace/", "Marketplace"],
    ["/pages/", "Pages"],
    ["/parties/", "Parties"]
  ]) {
    const response = await page.goto(route, { waitUntil: "domcontentloaded" });
    expect(response).not.toBeNull();
    expect(response!.status()).toBeLessThan(400);
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    await expect(page.getByText("নির্মাণাধীন — এখনো চালু নয়")).toBeVisible();
  }
});

test("More page exposes the complete User Panel destinations without Admin or Billing", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/more/", { waitUntil: "domcontentloaded" });
  for (const href of [
    "../profile/", "../friends/", "../messaging/", "../search/",
    "../community/", "../education/", "../design/",
    "../account/settings.html", "../account/privacy.html",
    "../account/security.html", "../account/help.html", "../about/", "../reels/", "../marketplace/", "../pages/", "../parties/"
  ]) {
    await expect(page.locator(`a[href="${href}"]`).first()).toBeAttached();
  }
  await expect(page.getByRole("button", { name: "Logout" })).toBeVisible();
  await expect(page.locator('a[href*="subscription"], a[href*="payments"], a[href*="/admin/"]')).toHaveCount(0);
  await expect(page.locator('a[href="../business/"]')).toHaveCount(0);
  await expect(page.getByText(/Developer|Tools|Business Offer|Business Developer/i)).toHaveCount(0);
  await expect(page.getByText(/Business Offer|Business Developer|\bBusiness\b/i)).toHaveCount(0);
});
