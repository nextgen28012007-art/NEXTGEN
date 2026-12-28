import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test("Messaging exposes photo/video P2P controls without preview elements", async ({ page }) => {
  const response = await page.goto("/messaging/");
  expect(response).not.toBeNull();
  expect(response!.status()).toBeLessThan(400);
  await expect(page.locator("#p2p-send-button")).toBeAttached();
  await expect(page.locator("#p2p-file-input")).toHaveAttribute("accept", "image/*,video/*");
  await expect(page.locator("#p2p-file-input")).toBeHidden();
  await expect(page.locator("#p2p-status")).toContainText("No previews");
  await expect(page.locator("#p2p-send-button")).toHaveText("Send photo/video directly");
});

test("P2P implementation transfers bytes only through WebRTC and stores signaling metadata only", async () => {
  const moduleSource = readFileSync("messaging/p2p-media.js", "utf8");
  const migration = readFileSync(
    "supabase/migrations/20261228230000_p2p_media_signaling.sql",
    "utf8"
  );
  expect(moduleSource).toContain("new RTCPeerConnection");
  expect(moduleSource).toContain("createDataChannel");
  expect(moduleSource).toContain("channel.send(chunk)");
  expect(moduleSource).toContain("new Blob(state.chunks");
  expect(moduleSource).toContain("MAX_FILE_BYTES = 100 * 1024 * 1024");
  expect(moduleSource).toContain("/^(image|video)\\//");
  expect(migration).toContain("p2p_media_offer_payload_check");
  expect(migration).toContain("cleanup_expired_p2p_media_signals");
  expect(moduleSource).toContain("cleanup_expired_p2p_media_signals");
  expect(moduleSource).not.toContain(".storage.from(");
  expect(moduleSource).not.toContain(".upload(");
  expect(moduleSource).not.toContain("createObjectURL(state.file");
  expect(migration).toContain("create table if not exists public.p2p_media_signals");
  expect(migration).toContain("enable row level security");
  expect(migration).toContain("force row level security");
  expect(migration).toContain("p2p_media_signals_payload_size");
  expect(migration).toContain("private.can_access_direct_conversation(conversation_id)");
  expect(migration).toContain("interval '24 hours'");
  expect(migration).not.toMatch(/bytea|storage\.buckets|storage\.objects/i);
});
