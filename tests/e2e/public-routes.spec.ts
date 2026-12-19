import { test, expect } from "@playwright/test";
const routes = [
  ["/", "NEXTGEN"],
  ["/account/auth.html", "Your NEXTGEN journey starts here."],
  ["/community/", "Share ideas. Grow together."],
  ["/education/", "Grow your skills."],
  ["/design/", "NEXTGEN Design"],
  ["/developer/", "Build. Test. Learn."],
  ["/payments/", "NEXTGEN Payment System"],
  ["/ai/chat.html", "NEXTGEN AI"]
] as const;
for (const [route, expected] of routes) {
  test(`static route responds: ${route}`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response, `No HTTP response for ${route}`).not.toBeNull();
    expect(response!.status()).toBeLessThan(400);
    await expect(page.locator("body")).toContainText(expected);
  });
}
