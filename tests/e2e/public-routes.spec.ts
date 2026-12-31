import { test, expect } from "@playwright/test";

const publicRoutes = [
  ["/", "NEXTGEN"],
  ["/account/auth.html", "Your NEXTGEN journey starts here."]
] as const;

for (const [route, expected] of publicRoutes) {
  test(`public page responds: ${route}`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response, `No HTTP response for ${route}`).not.toBeNull();
    expect(response!.status()).toBeLessThan(400);
    await expect(page.locator("body")).toContainText(expected);
  });
}

test("deferred Admin Panel routes are not exposed in the User Panel release", async ({ page }) => {
  for (const route of ["/admin/", "/admin/roles.html", "/admin/community-moderation.html"]) {
    const response = await page.goto(route);
    expect(response, `No HTTP response for deferred route ${route}`).not.toBeNull();
    expect(response!.status(), `${route} must remain unavailable until the Owner explicitly resumes Admin work`).toBe(404);
  }
});
