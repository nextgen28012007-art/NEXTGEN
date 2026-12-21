import { test, expect } from "@playwright/test";

const routes = [
  ["/", "NEXTGEN"],
  ["/account/auth.html", "Your NEXTGEN journey starts here."],
  ["/account/help.html", "Help Center"]
] as const;

for (const [route, expected] of routes) {
  test(`public page responds: ${route}`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response, `No HTTP response for ${route}`).not.toBeNull();
    expect(response!.status()).toBeLessThan(400);
    await expect(page.locator("body")).toContainText(expected);
  });
}

test("Help Center FAQ search and category filters work", async ({ page }) => {
  await page.goto("/account/help.html");
  const articles=page.locator(".faq-item");
  await expect(articles).toHaveCount(11);
  await page.locator("#faq-search").fill("manual verification");
  await expect(articles.filter({hasText:"How do subscription payments work?"})).toBeVisible();
  await expect(articles.filter({hasText:"How do I create a NEXTGEN account?"})).toBeHidden();
  await page.locator("#faq-search").fill("");
  await page.locator('[data-filter="learning"]').click();
  await expect(articles.filter({hasText:"Are live classes and certificates available?"})).toBeVisible();
  await expect(articles.filter({hasText:"How do subscription payments work?"})).toBeHidden();
  await expect(page.locator("#faq-count")).toContainText("1 of 11");
});

test("public dashboard has honest status and keeps Owner controls separate", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Workspace Status" })).toBeVisible();
  await expect(page.getByRole("link", { name: "My Profile" })).toHaveAttribute("href", "/account/profile.html");
  await expect(page.getByRole("link", { name: /Admin Panel/ })).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("Md Sourov");
  await expect(page.locator("body")).not.toContainText("Platform Overview (illustrative UI)");
});

test("public dashboard remains usable at common mobile width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Workspace Status" })).toBeVisible();
  await expect(page.locator("#menuToggle")).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
    overflowing: [...document.querySelectorAll("body *")]
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return style.display !== "none" && style.visibility !== "hidden" &&
          rect.width > 0 && rect.right > document.documentElement.clientWidth + 1;
      })
      .slice(0, 12)
      .map((element) => ({
        tag: element.tagName.toLowerCase(),
        id: element.id,
        className: typeof element.className === "string" ? element.className : "",
        right: Math.round(element.getBoundingClientRect().right),
        width: Math.round(element.getBoundingClientRect().width)
      }))
  }));
  expect(
    dimensions.content,
    `Horizontal overflow: ${JSON.stringify(dimensions.overflowing)}`
  ).toBeLessThanOrEqual(dimensions.viewport + 1);
});
