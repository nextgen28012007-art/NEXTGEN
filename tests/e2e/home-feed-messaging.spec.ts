import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test("Home Feed exposes the public feed and one-photo composer", async ({ page }) => {
  const response = await page.goto("/");
  expect(response).not.toBeNull();
  expect(response!.status()).toBeLessThan(400);
  await expect(page.getByRole("heading", { name: "Home Feed" })).toBeVisible();
  await expect(page.locator("#postComposer")).toBeVisible();
  await expect(page.locator("#postText")).toHaveAttribute("maxlength", "3000");
  await expect(page.locator("#postPhoto")).toHaveAttribute("accept", "image/jpeg,image/png,image/webp");
  await expect(page.locator("#feedList")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Stories", exact: true })).toBeVisible();
  await expect(page.getByText("Stories are being prepared")).toBeVisible();
  await expect(page.getByRole("button", { name: /Video/i })).toHaveCount(0);
  await expect(page.locator("#postComposer input[type=file]")).toBeAttached();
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
