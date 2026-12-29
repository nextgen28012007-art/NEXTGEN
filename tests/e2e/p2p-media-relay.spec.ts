import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test("Messaging exposes encrypted relay media controls", async ({ page }) => {
  const response = await page.goto("/messaging/");
  expect(response).not.toBeNull();
  expect(response!.status()).toBeLessThan(400);
  await expect(page.locator("#p2p-send-button")).toBeAttached();
  await expect(page.locator("#p2p-file-input")).toHaveAttribute("accept", "image/*,video/*");
  await expect(page.locator("#p2p-status")).toContainText("Encrypted temporary relay");
  await expect(page.locator("#p2p-retry-button")).toBeAttached();
});

test("relay client, Worker and database authorization enforce the intended boundaries", async () => {
  const client = readFileSync("messaging/p2p-media-relay.js", "utf8");
  const messaging = readFileSync("messaging/messaging.js", "utf8");
  const worker = readFileSync("workers/p2p-media-relay/index.js", "utf8");
  const authorization = readFileSync("supabase/migrations/20261228233000_p2p_media_relay_authorization.sql", "utf8");
  const signaling = readFileSync("supabase/migrations/20261228230000_p2p_media_signaling.sql", "utf8");
  const acknowledgement = readFileSync("supabase/migrations/20261228234000_p2p_media_delivery_ack.sql", "utf8");

  expect(client).toContain('name: "AES-GCM"');
  expect(client).toContain("crypto.subtle.encrypt");
  expect(client).toContain("crypto.subtle.decrypt");
  expect(client).toContain('"/v1/transfers"');
  expect(client).toContain("loadPendingOffers");
  expect(messaging).toContain("nextgen:last-open-conversation:");
  expect(messaging).toContain("sessionStorage.setItem");
  expect(messaging).toContain("sessionStorage.getItem");
  expect(messaging).toContain("savedConversationId");
  expect(client).toContain("const attempted = new Set()");
  expect(client).toContain("acknowledge_p2p_media_delivery");
  expect(client).toContain("for (const recipientId of activeRecipients)");
  expect(client).not.toContain("Promise.all(activeRecipients");
  expect(client).not.toContain(".storage.from(");
  expect(client).not.toContain(".upload(");

  expect(worker).toContain("env.MEDIA_BUCKET.put");
  expect(worker).toContain('user.id !== meta.recipientId');
  expect(worker).toContain("authorizedConversation(user, meta.conversationId, meta.senderId, env)");
  expect(worker).toContain("env.MEDIA_BUCKET.delete");
  expect(worker).toContain("async scheduled");
  expect(worker).toContain("new TransformStream");
  expect(worker).toContain("MAX_BYTES + 16");
  expect(worker).toContain("/auth/v1/user");
  expect(worker).toContain("authorize_p2p_media_relay");

  expect(authorization).toContain("private.can_access_direct_conversation");
  expect(authorization).toContain("sender_member.left_at is null");
  expect(authorization).toContain("recipient_member.left_at is null");
  expect(authorization).toContain("security invoker");
  expect(authorization).toContain("revoke all on function public.authorize_p2p_media_relay");

  expect(signaling).toContain("enable row level security");
  expect(signaling).toContain("force row level security");
  expect(signaling).toContain("private.cleanup_expired_p2p_media_signals_impl");
  expect(signaling).toContain("security invoker");

  expect(acknowledgement).toContain("recipient_id = auth.uid()");
  expect(acknowledgement).toContain("signal_type = " + String.fromCharCode(39) + "offer" + String.fromCharCode(39));
  expect(acknowledgement).toContain("security invoker");
  expect(acknowledgement).toContain("revoke all on function public.acknowledge_p2p_media_delivery");
});
