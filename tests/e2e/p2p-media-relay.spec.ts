import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test("Messaging uses encrypted temporary relay for offline photo/video delivery", async ({ page }) => {
  const response = await page.goto("/messaging/");
  expect(response).not.toBeNull();
  expect(response!.status()).toBeLessThan(400);
  await expect(page.locator("#p2p-send-button")).toBeAttached();
  await expect(page.locator("#p2p-file-input")).toHaveAttribute("accept", "image/*,video/*");
  await expect(page.locator("#p2p-status")).toContainText("Encrypted temporary relay");
  await expect(page.locator("#p2p-retry-button")).toBeAttached();
});

test("media client encrypts before upload and never uses Supabase Storage", async () => {
  const client = readFileSync("messaging/p2p-media-relay.js", "utf8");
  const worker = readFileSync("workers/p2p-media-relay/index.js", "utf8");
  const migration = readFileSync(
    "supabase/migrations/20261228233000_p2p_media_relay_authorization.sql",
    "utf8"
  );
  expect(client).toContain('name: "AES-GCM"');
  expect(client).toContain("crypto.subtle.encrypt");
  expect(client).toContain('"/v1/transfers"');
  expect(client).toContain("relayTransferId");
  expect(client).toContain("loadPendingOffers");
  expect(client).toContain("cleanup_expired_p2p_media_signals");
  expect(client).toContain("acknowledge_p2p_media_delivery");
  expect(client).toContain("const attempted = new Set()");
  expect(client).toContain("acknowledge_p2p_media_delivery");
  expect(client).toContain("const attempted = new Set()");
  expect(client).not.toContain(".storage.from(");
  expect(client).not.toContain(".upload(");
  expect(worker).toContain("env.MEDIA_BUCKET.put");
  expect(worker).toContain('user.id !== meta.recipientId');
  expect(worker).toContain("env.MEDIA_BUCKET.delete");
  expect(worker).toContain("async scheduled");
  expect(worker).toContain("new TransformStream");
  expect(worker).toContain("MAX_BYTES + 16");
  expect(worker).toContain("new TransformStream");
  expect(worker).toContain("MAX_BYTES + 16");
  expect(worker).toContain("/auth/v1/user");
  expect(worker).toContain("authorize_p2p_media_relay");
  expect(migration).toContain("private.can_access_direct_conversation");
  expect(migration).toContain("sender_member.left_at is null");
  expect(migration).toContain("recipient_member.left_at is null");
  expect(migration).toContain("revoke all on function public.authorize_p2p_media_relay");
  expect(migration).toContain("security invoker");
  const acknowledgement = readFileSync("supabase/migrations/20261228234000_p2p_media_delivery_ack.sql", "utf8");
  expect(acknowledgement).toContain("recipient_id = auth.uid()");
  expect(acknowledgement).toContain("security invoker");
  const acknowledgement = readFileSync("supabase/migrations/20261228234000_p2p_media_delivery_ack.sql", "utf8");
  expect(acknowledgement).toContain("recipient_id = auth.uid()");
  expect(acknowledgement).toContain("signal_type = " + String.fromCharCode(39) + "offer" + String.fromCharCode(39));
  expect(acknowledgement).toContain("revoke all on function public.acknowledge_p2p_media_delivery");
});
