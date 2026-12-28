import { test, expect } from "@playwright/test";

test("Home Feed exposes the public feed and one-photo composer", async ({ page }) => {
  const response = await page.goto("/");
  expect(response).not.toBeNull();
  expect(response!.status()).toBeLessThan(400);
  await expect(page.getByRole("heading", { name: "Public News Feed" })).toBeVisible();
  await expect(page.locator("#postComposer")).toBeVisible();
  await expect(page.locator("#postText")).toHaveAttribute("maxlength", "3000");
  await expect(page.locator("#postPhoto")).toHaveAttribute("accept", "image/jpeg,image/png,image/webp");
  await expect(page.locator("#feedList")).toBeVisible();
});

test("Messaging page exposes one-to-one text messaging controls", async ({ page }) => {
  const response = await page.goto("/messaging/");
  expect(response).not.toBeNull();
  expect(response!.status()).toBeLessThan(400);
  await expect(page.getByRole("heading", { name: "Messaging", exact: true })).toBeVisible();
  await expect(page.getByText("One-to-one text conversations with other NEXTGEN users.")).toBeVisible();
  await expect(page.locator("#user-search")).toHaveAttribute("minlength", "2");
  await expect(page.locator("#message-input")).toHaveAttribute("maxlength", "4000");
  await expect(page.locator("#load-older-messages")).toBeAttached();
  await expect(page.locator("#conversation-list")).toBeVisible();
});
