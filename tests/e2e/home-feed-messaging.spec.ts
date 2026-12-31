import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test("Home Feed exposes the public feed and one-photo composer", async ({ page }) => {
  const response = await page.goto("/");
  expect(response).not.toBeNull();
  expect(response!.status()).toBeLessThan(400);
  await expect(page.getByRole("heading", { name: "Home Feed" })).toBeVisible();
  await expect(page.locator("#postComposer")).toBeVisible();
  await expect(page.locator("#postText")).toHaveAttribute("maxlength", "3000");
  await expect(page.locator("#postAudience")).toHaveValue("public");
  await expect(page.locator("#postPhoto")).toHaveAttribute("accept", "image/jpeg,image/png,image/webp");
  await expect(page.locator("#feedList")).toBeVisible();

  const primaryLinks = page.locator(".ng-nav a");
  await expect(primaryLinks).toHaveCount(5);
  await expect(primaryLinks.nth(0)).toHaveAttribute("aria-current", "page");
  await expect(primaryLinks.nth(0)).toHaveAttribute("href", "index.html");
  await expect(primaryLinks.nth(1)).toHaveAttribute("href", "friends/");
  await expect(primaryLinks.nth(2)).toHaveAttribute("href", "messaging/");
  await expect(primaryLinks.nth(3)).toHaveAttribute("href", "features/");
  await expect(primaryLinks.nth(4)).toHaveAttribute("href", "more/");
  await expect(page.getByRole("link", { name: "My Profile" })).toBeAttached();
  await expect(page.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "account/privacy.html");
  await page.getByRole("button", { name: "Account" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  const homeScript = readFileSync("assets/js/home-feed.js", "utf8");
  expect(homeScript).toContain('supabase.auth.signOut()');
  expect(homeScript).toContain('location.replace("account/auth.html")');

  // Profile is authenticated and redirects signed-out visitors to auth.html.
  // Verify its navigation markup directly here; authenticated navigation is covered
  // by the signed-in User Panel browser test.
  const profileHtml = readFileSync("account/profile.html", "utf8");
  expect(profileHtml).toContain('href="privacy.html">Privacy</a>');
  const privacyHtml = readFileSync("account/privacy.html", "utf8");
  expect(privacyHtml).toContain('href="privacy.html" aria-current="page">Privacy</a>');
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

test("Messaging database migration includes sender and stable pagination indexes", async () => {
  const migration = readFileSync(
    "supabase/migrations/20261228130000_messaging_query_indexes.sql",
    "utf8"
  );
  expect(migration).toContain("direct_messages_sender_created_idx");
  expect(migration).toContain("on public.direct_messages (sender_id, created_at desc)");
  expect(migration).toContain("direct_messages_conversation_created_id_idx");
  expect(migration).toContain("(conversation_id, created_at desc, id desc)");
  expect(migration).toContain("drop index if exists public.direct_messages_conversation_created_idx");
});
