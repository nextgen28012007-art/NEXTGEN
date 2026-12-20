import { test, expect } from "@playwright/test";

const routes = [
  ["/", "NEXTGEN"],
  ["/account/auth.html", "Your NEXTGEN journey starts here."],
  ["/admin/community-moderation.html", "Community Moderation"],
  ["/admin/payments.html", "Loading payment review"],
  ["/payments/", "Subscription Management"],
  ["/account/subscription.html", "Subscription & Billing"]
] as const;

for (const [route, expected] of routes) {
  test(`public page responds: ${route}`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response, `No HTTP response for ${route}`).not.toBeNull();
    expect(response!.status()).toBeLessThan(400);
    await expect(page.locator("body")).toContainText(expected);
  });
}
