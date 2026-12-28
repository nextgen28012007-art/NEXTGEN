import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const sb = cfg.url && cfg.publishableKey ? createClient(cfg.url, cfg.publishableKey) : null;
const relayUrl = String(window.NEXTGEN_MEDIA_RELAY_URL || cfg.mediaRelayUrl || "").replace(/\/$/, "");
const MAX_FILE_BYTES = 100 * 1024 * 1024;
let user = null;
let activeConversation = null;
let activeRecipients = [];
const activeTransfers = new Set();

const $ = (id) => document.getElementById(id);
function status(message, kind = "info") {
  const el = $("p2p-status");
  if (!el) return;
  el.textContent = message;
  el.dataset.kind = kind;
}
function uuid() { return crypto.randomUUID(); }
function toBase64(bytes) {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function fromBase64(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
function safeFilename(value) {
  return String(value || "NEXTGEN-media").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").slice(0, 180) || "NEXTGEN-media";
}
async function authHeaders() {
  const { data, error } = await sb.auth.getSession();
  if (error || !data.session?.access_token) throw new Error("Please sign in again to transfer media.");
  return { authorization: "Bearer " + data.session.access_token };
}
async function saveSignal({ conversationId, recipientId, transferId, type, payload }) {
  const { error } = await sb.from("p2p_media_signals").insert({
    conversation_id: conversationId,
    sender_id: user.id,
    recipient_id: recipientId,
    transfer_id: transferId,
    signal_type: type,
    payload,
    expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
  });
  if (error) throw error;
}
async function sendFileToRecipient(file, recipientId, conversationId) {
  const transferId = uuid();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const rawKey = await crypto.subtle.exportKey("raw", key);
  const clearBytes = await file.arrayBuffer();
  const cipherBytes = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, clearBytes);
  const headers = await authHeaders();
  Object.assign(headers, {
    "content-type": "application/octet-stream",
    "x-conversation-id": conversationId,
    "x-recipient-id": recipientId,
    "x-expires-at": expiresAt
  });
  const uploaded = await fetch(relayUrl + "/v1/transfers", {
    method: "POST", headers, body: new Blob([cipherBytes], { type: "application/octet-stream" })
  });
  if (!uploaded.ok) {
    const detail = await uploaded.json().catch(() => ({}));
    throw new Error(detail.error || "Encrypted upload to temporary relay failed.");
  }
  const relay = await uploaded.json();
  if (!relay.transferId) throw new Error("Temporary relay returned no transfer ID.");
  await saveSignal({
    conversationId, recipientId, transferId,
    type: "offer",
    payload: {
      description: { transport: "encrypted-temporary-relay" },
      relayTransferId: relay.transferId,
      encryption: { algorithm: "AES-GCM", key: toBase64(rawKey), iv: toBase64(iv) },
      file: { name: safeFilename(file.name), size: file.size, mime: file.type, encryptedSize: cipherBytes.byteLength }
    }
  });
}
async function downloadOffer(signal) {
  if (activeTransfers.has(signal.transfer_id)) return;
  activeTransfers.add(signal.transfer_id);
  try {
    const payload = signal.payload || {};
    const file = payload.file || {};
    const encryption = payload.encryption || {};
    if (!payload.relayTransferId || encryption.algorithm !== "AES-GCM" ||
        !Number.isSafeInteger(file.size) || file.size < 1 || file.size > MAX_FILE_BYTES ||
        !/^(image|video)\//.test(file.mime || "")) {
      throw new Error("Incoming media metadata is invalid or unsupported.");
    }
    status("Encrypted media is waiting. Downloading automatically…");
    if ($("p2p-retry-button")) $("p2p-retry-button").hidden = true;
    const headers = await authHeaders();
    const response = await fetch(relayUrl + "/v1/transfers/" + encodeURIComponent(payload.relayTransferId), { headers });
    if (!response.ok) {
      const detail = await response.json().catch(() => ({}));
      throw new Error(detail.error || "Could not download encrypted media.");
    }
    const cipherBytes = await response.arrayBuffer();
    if (cipherBytes.byteLength !== file.size + 16 || cipherBytes.byteLength !== file.encryptedSize) {
      throw new Error("Downloaded media size did not match the message.");
    }
    const key = await crypto.subtle.importKey("raw", fromBase64(encryption.key), { name: "AES-GCM" }, false, ["decrypt"]);
    const clearBytes = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(encryption.iv) }, key, cipherBytes);
    if (clearBytes.byteLength !== file.size) throw new Error("Decrypted file size did not match.");
    const blob = new Blob([clearBytes], { type: file.mime });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = safeFilename(file.name);
    anchor.hidden = true;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    const deleteHeaders = await authHeaders();
    const deleted = await fetch(relayUrl + "/v1/transfers/" + encodeURIComponent(payload.relayTransferId), { method: "DELETE", headers: deleteHeaders });
    if (!deleted.ok) throw new Error("Download started, but temporary relay cleanup could not be confirmed.");
    const { error: ackError } = await sb.rpc("acknowledge_p2p_media_delivery", { p_transfer_id: signal.transfer_id });
    if (ackError) throw new Error("Download started, but the pending message could not be acknowledged. It may retry.");
    await saveSignal({
      conversationId: signal.conversation_id,
      recipientId: signal.sender_id,
      transferId: signal.transfer_id,
      type: "complete",
      payload: { receivedBytes: file.size, relayDeleted: true }
    });
    status("Download started. The encrypted temporary copy and pending offer were deleted.", "success");
  } catch (error) {
    status(error.message || "Media download failed. The sender's device does not need to be online; retry when the relay is available.", "error");
    if ($("p2p-retry-button")) $("p2p-retry-button").hidden = false;
    console.error("NEXTGEN encrypted media receive failed", error);
  } finally {
    activeTransfers.delete(signal.transfer_id);
  }
}
async function handleSignal(signal) {
  if (!signal || signal.sender_id === user.id || signal.expires_at <= new Date().toISOString()) return;
  if (signal.signal_type === "offer") await downloadOffer(signal);
  if (signal.signal_type === "complete") status("Recipient downloaded the media successfully.", "success");
}
async function loadPendingOffers() {
  if (!sb || !user || !relayUrl || !navigator.onLine) return;
  const attempted = new Set();
  while (true) {
    const { data, error } = await sb.from("p2p_media_signals")
      .select("id,conversation_id,sender_id,recipient_id,transfer_id,signal_type,payload,expires_at")
      .eq("recipient_id", user.id).eq("signal_type", "offer")
      .gt("expires_at", new Date().toISOString()).order("created_at", { ascending: true }).limit(20);
    if (error) {
      console.warn("Could not load pending encrypted media", error);
      return;
    }
    const pending = (data || []).filter((signal) => !attempted.has(signal.id));
    if (!pending.length) break;
    for (const signal of pending) {
      attempted.add(signal.id);
      await handleSignal(signal);
    }
  }
}
async function init() {
  if (!sb || !window.crypto?.subtle || !window.crypto?.randomUUID) return;
  const { data, error } = await sb.auth.getUser();
  user = data?.user || null;
  if (error || !user) return;
  if (!relayUrl) {
    status("Encrypted temporary relay is not configured yet. Media transfer is unavailable.", "error");
    return;
  }
  const cleanup = await sb.rpc("cleanup_expired_p2p_media_signals");
  if (cleanup.error) console.warn("Expired signaling cleanup unavailable", cleanup.error);
  sb.channel("nextgen-media-incoming-" + user.id)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "p2p_media_signals", filter: "recipient_id=eq." + user.id },
      (event) => handleSignal(event.new))
    .subscribe();
  sb.channel("nextgen-media-outgoing-" + user.id)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "p2p_media_signals", filter: "sender_id=eq." + user.id },
      (event) => handleSignal(event.new))
    .subscribe();
  await loadPendingOffers();
  $("p2p-send-button")?.addEventListener("click", () => $("p2p-file-input")?.click());
  $("p2p-retry-button")?.addEventListener("click", loadPendingOffers);
  $("p2p-file-input")?.addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !activeConversation) return;
    if (!/^image\//.test(file.type) && !/^video\//.test(file.type)) return status("Only image and video files are supported.", "error");
    if (!file.size || file.size > MAX_FILE_BYTES) return status("Choose a file up to 100 MB.", "error");
    if (!activeRecipients.length) return status("No eligible conversation recipients were found.", "error");
    const button = $("p2p-send-button");
    button.disabled = true;
    try {
      let sent = 0;
      const failed = [];
      for (const recipientId of activeRecipients) {
        status("Encrypting and sending securely… " + (sent + 1) + "/" + activeRecipients.length);
        try {
          await sendFileToRecipient(file, recipientId, activeConversation);
          sent += 1;
        } catch (error) {
          failed.push(error?.message || "Transfer failed");
        }
      }
      if (sent === activeRecipients.length) {
        status("Sent to all " + sent + " recipient(s). They can download when they next come online.", "success");
      } else if (sent > 0) {
        status("Sent to " + sent + " of " + activeRecipients.length + " recipients. " + failed.length + " transfer(s) failed.", "error");
      } else {
        throw new Error(failed[0] || "No media transfer could be sent.");
      }
    } catch (error) {
      status(error.message || "Encrypted media could not be sent.", "error");
    } finally {
      button.disabled = false;
    }
  });
}
window.addEventListener("nextgen:conversation-open", (event) => {
  activeConversation = event.detail?.conversationId || null;
  activeRecipients = Array.isArray(event.detail?.recipientIds) ? event.detail.recipientIds : [];
});
window.addEventListener("online", loadPendingOffers);
init().catch((error) => console.error("NEXTGEN encrypted media initialization failed", error));
