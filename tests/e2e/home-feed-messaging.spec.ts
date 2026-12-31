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
});

test("Messaging page exposes private and group text messaging controls", async ({ page }) => {
  const response = await page.goto("/messaging/");
  expect(response).not.toBeNull();
  expect(response!.status()).toBeLessThan(400);
  await expect(page.getByRole("heading", { name: "Messaging", exact: true })).toBeVisible();
  await expect(page.getByText("Private one-to-one and member-only group text conversations.")).toBeVisible();
  await expect(page.locator("#group-mode-toggle")).toHaveText("Create Group");
  await expect(page.locator("#group-creator")).toBeHidden();
  await expect(page.locator("#create-group-button")).toBeDisabled();
  await expect(page.locator("#leave-group-button")).toBeAttached();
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

test("Group messaging migration enforces membership and joined/left history boundaries", async () => {
  const migration = readFileSync(
    "supabase/migrations/20261228220000_group_text_messaging.sql",
    "utf8"
  );
  expect(migration).toContain("private.can_read_direct_message");
  expect(migration).toContain("p_created_at >= m.joined_at");
  expect(migration).toContain("p_created_at <= m.left_at");
  expect(migration).toContain("private.can_access_direct_conversation");
  expect(migration).toContain("create_group_conversation_impl");
  expect(migration).toContain("add_group_member_impl");
  expect(migration).toContain("remove_group_member_impl");
  expect(migration).toContain("leave_group_conversation_impl");
  expect(migration).toContain("list_group_members_impl");
  expect(migration).toContain("revoke insert, update, delete on public.direct_conversation_members");
  expect(migration).toContain("conversation_type = 'group'");
  expect(migration).toContain("private.enforce_direct_message_identity");
  expect(migration).toContain("new.created_at := clock_timestamp()");
  expect(migration).toContain("created_at >= m.joined_at");
  expect(migration).toContain("created_at <= clock_timestamp()");
});
