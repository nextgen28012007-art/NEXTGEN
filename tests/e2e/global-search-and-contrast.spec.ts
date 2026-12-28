import { test, expect } from "@playwright/test";

test.describe("Global Search", () => {
  test("finds English module names and opens the selected result", async ({ page }) => {
    await page.goto("/search/?q=education");
    await expect(page.getByRole("heading", { name: "Search NEXTGEN" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "NEXTGEN accounts" })).toBeVisible();
    await expect(page.locator("#query")).toHaveAttribute("placeholder", /NEXTGEN ID/);
    const result = page.getByRole("link", { name: /Education/ }).first();
    await expect(result).toBeVisible();
    await result.click();
    await expect(page).toHaveURL(/\/education\//);
    await expect(page.locator("body")).toContainText(/Grow your skills|Education/i);
  });

  test("finds Bengali keywords present in the published catalogue", async ({ page }) => {
    await page.goto("/search/?q=" + encodeURIComponent("প্রশ্ন"));
    await expect(page.locator("#results")).toContainText("NEXTGEN AI");
  });

  test("shows a clear no-results message for unknown terms", async ({ page }) => {
    await page.goto("/search/?q=" + encodeURIComponent("zzzxqv-no-such-module"));
    await expect(page.locator("#summary")).toContainText("No exact match found");
    await expect(page.locator("#results .empty")).toContainText("does not search the open web");
  });


  test("home page shows a left-side Search shortcut that opens the dedicated search page", async ({ page }) => {
    await page.goto("/");
    const shortcut = page.getByRole("link", { name: /Search NEXTGEN/ }).first();
    await expect(shortcut).toBeVisible();
    await shortcut.click();
    await expect(page).toHaveURL(/\/search\/$/);
    await expect(page.getByRole("heading", { name: "Search NEXTGEN" })).toBeVisible();
  });


  test("Home top bar includes a Notification link to the inbox", async ({ page }) => {
    await page.goto("/");
    const notifications = page.getByRole("link", { name: /Notifications/ });
    await expect(notifications).toBeVisible();
    await expect(notifications).toHaveAttribute("href", "account/notifications.html");
  });


  test("Notification shortcut is present across the social navigation pages", async ({ page }) => {
    for (const path of ["/", "/profile/", "/features/", "/messaging/", "/more/", "/search/"]) {
      await page.goto(path);
      const notificationLink = page.locator("#notificationLink");
      await expect(notificationLink, path).toBeVisible();
      await expect(notificationLink, path).toHaveAttribute("href", /account\/notifications\.html$/);
    }
  });

  test("dedicated search page includes private history and delete controls", async ({ page }) => {
    await page.goto("/search/");
    await expect(page.getByRole("heading", { name: "Recent Searches" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Clear History" })).toBeVisible();
    await expect(page.locator("#historyList")).toBeVisible();
  });

  test("search form adapts to a narrow mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/search/");
    await expect(page.locator("#query")).toBeVisible();
    const direction = await page.locator("#ng-search .search-form").evaluate(el => getComputedStyle(el).flexDirection);
    expect(direction).toBe("column");
  });
});

test("payment checkout requires sign-in before showing payment instructions", async ({ page }) => {
  const response = await page.goto("/payments/checkout.html?plan=pro_monthly");
  expect(response).not.toBeNull();
  expect(response!.status()).toBeLessThan(400);
  await expect.poll(() => {
    const url = new URL(page.url());
    return url.pathname.endsWith("/account/auth.html") && url.searchParams.get("next") === "payments";
  }).toBe(true);
  await expect(page.locator("#auth-title")).toContainText("Your NEXTGEN journey starts here.");
  await expect(page.locator("#login-tab")).toBeVisible();
});
