import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const sb = cfg.url && cfg.publishableKey ? createClient(cfg.url, cfg.publishableKey) : null;
const $ = (id) => document.getElementById(id);
const MAX_FILE_BYTES = 100 * 1024 * 1024;
const CHUNK_BYTES = 16 * 1024;
const MAX_BUFFERED_BYTES = 1024 * 1024;
const peers = new Map();
let user = null;
let activeConversation = null;
let activeRecipients = [];

function showStatus(message, kind = "info") {
  const status = $("p2p-status");
  if (!status) return;
  status.textContent = message;
  status.dataset.kind = kind;
}
function makeId() {
  return crypto.randomUUID();
}
function waitForIceGathering(pc) {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((resolve) => {
    const timeout = window.setTimeout(resolve, 12000);
    pc.addEventListener("icegatheringstatechange", () => {
      if (pc.iceGatheringState === "complete") {
        window.clearTimeout(timeout);
        resolve();
      }
    });
  });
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
function closePeer(transferId) {
  const peer = peers.get(transferId);
  if (!peer) return;
  try { peer.channel?.close(); } catch {}
  try { peer.pc?.close(); } catch {}
  peers.delete(transferId);
}
function makePeer(transferId, conversationId, remoteUserId, file, role) {
  const pc = new RTCPeerConnection({
    iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
  });
  const state = { pc, channel: null, conversationId, remoteUserId, file, role, chunks: [], receivedBytes: 0, metadata: null };
  peers.set(transferId, state);
  pc.addEventListener("connectionstatechange", () => {
    if (["failed", "closed"].includes(pc.connectionState)) {
      showStatus("Direct connection failed. No server upload or relay fallback is used.", "error");
      closePeer(transferId);
    }
  });
  pc.addEventListener("datachannel", (event) => attachChannel(transferId, event.channel));
  return state;
}
function attachChannel(transferId, channel) {
  const state = peers.get(transferId);
  if (!state) { channel.close(); return; }
  state.channel = channel;
  channel.binaryType = "arraybuffer";
  channel.addEventListener("open", async () => {
    if (state.role !== "sender" || !state.file) return;
    try {
      channel.send(JSON.stringify({
        kind: "file-meta",
        name: state.file.name,
        size: state.file.size,
        mime: state.file.type || "application/octet-stream",
        lastModified: state.file.lastModified
      }));
      for (let offset = 0; offset < state.file.size; offset += CHUNK_BYTES) {
        if (channel.readyState !== "open") throw new Error("Peer connection closed.");
        while (channel.bufferedAmount > MAX_BUFFERED_BYTES) {
          await new Promise((resolve) => {
            channel.addEventListener("bufferedamountlow", resolve, { once: true });
            channel.bufferedAmountLowThreshold = MAX_BUFFERED_BYTES / 2;
          });
        }
        const chunk = await state.file.slice(offset, offset + CHUNK_BYTES).arrayBuffer();
        channel.send(chunk);
        const pct = Math.min(100, Math.round(((offset + chunk.byteLength) / state.file.size) * 100));
        showStatus("Sending directly to recipient: " + pct + "%");
      }
      showStatus("Direct transfer sent. Waiting for recipient confirmation…", "success");
    } catch (error) {
      showStatus(error.message || "Direct transfer failed.", "error");
      closePeer(transferId);
    }
  });
  channel.addEventListener("message", async (event) => {
    if (state.role !== "receiver") return;
    if (typeof event.data === "string") {
      try {
        const data = JSON.parse(event.data);
        if (data.kind === "file-meta" && Number.isSafeInteger(data.size) && data.size > 0 && data.size <= MAX_FILE_BYTES) {
          state.metadata = data;
          state.chunks = [];
          state.receivedBytes = 0;
          showStatus("Receiving file directly. It will become available only after download completes.");
        }
      } catch {}
      return;
    }
    if (!state.metadata || !(event.data instanceof ArrayBuffer)) return;
    state.chunks.push(event.data);
    state.receivedBytes += event.data.byteLength;
    if (state.receivedBytes > state.metadata.size) {
      showStatus("Received data did not match the announced file size.", "error");
      closePeer(transferId);
      return;
    }
    showStatus("Downloading directly: " + Math.round(state.receivedBytes / state.metadata.size * 100) + "%");
    if (state.receivedBytes === state.metadata.size) {
      const blob = new Blob(state.chunks, { type: state.metadata.mime });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = state.metadata.name || "NEXTGEN-media";
      anchor.hidden = true;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      showStatus("Download complete. The file is now available on this device.", "success");
      try {
        await saveSignal({
          conversationId: state.conversationId,
          recipientId: state.remoteUserId,
          transferId,
          type: "complete",
          payload: { receivedBytes: state.receivedBytes }
        });
      } catch (error) { console.warn("P2P completion receipt could not be sent", error); }
      closePeer(transferId);
    }
  });
}
async function sendFileToRecipient(file, recipientId, conversationId) {
  const transferId = makeId();
  const state = makePeer(transferId, conversationId, recipientId, file, "sender");
  const channel = state.pc.createDataChannel("nextgen-p2p-file", { ordered: true });
  attachChannel(transferId, channel);
  const offer = await state.pc.createOffer();
  await state.pc.setLocalDescription(offer);
  await waitForIceGathering(state.pc);
  await saveSignal({
    conversationId, recipientId, transferId, type: "offer",
    payload: {
      description: state.pc.localDescription.toJSON(),
      file: { name: file.name, size: file.size, mime: file.type || "application/octet-stream" }
    }
  });
}
async function handleSignal(signal) {
  if (!signal || signal.sender_id === user.id || signal.expires_at <= new Date().toISOString()) return;
  if (signal.signal_type === "offer") {
    if (peers.has(signal.transfer_id)) return;
    const file = signal.payload?.file;
    if (!file || !Number.isSafeInteger(file.size) || file.size < 1 || file.size > MAX_FILE_BYTES || !/^(image|video)\//.test(file.mime || "")) {
      showStatus("Incoming file is not supported or exceeds the 100 MB limit.", "error");
      return;
    }
    const state = makePeer(signal.transfer_id, signal.conversation_id, signal.sender_id, null, "receiver");
    try {
      await state.pc.setRemoteDescription(signal.payload.description);
      const answer = await state.pc.createAnswer();
      await state.pc.setLocalDescription(answer);
      await waitForIceGathering(state.pc);
      await saveSignal({
        conversationId: signal.conversation_id,
        recipientId: signal.sender_id,
        transferId: signal.transfer_id,
        type: "answer",
        payload: { description: state.pc.localDescription.toJSON() }
      });
      showStatus("Connecting directly to sender. No preview will be shown.");
    } catch (error) {
      showStatus(error.message || "Could not accept the direct transfer.", "error");
      closePeer(signal.transfer_id);
    }
    return;
  }
  const state = peers.get(signal.transfer_id);
  if (!state || state.remoteUserId !== signal.sender_id && state.remoteUserId !== signal.recipient_id) return;
  if (signal.signal_type === "answer" && state.role === "sender") {
    try { await state.pc.setRemoteDescription(signal.payload.description); }
    catch (error) { showStatus(error.message || "Could not establish direct connection.", "error"); closePeer(signal.transfer_id); }
  } else if (signal.signal_type === "complete" && state.role === "sender") {
    showStatus("Recipient confirmed the direct download.", "success");
    closePeer(signal.transfer_id);
  } else if (signal.signal_type === "reject") {
    showStatus("Recipient declined the file transfer.", "error");
    closePeer(signal.transfer_id);
  }
}
async function loadPendingOffers() {
  const { data, error } = await sb.from("p2p_media_signals")
    .select("id,conversation_id,sender_id,recipient_id,transfer_id,signal_type,payload,expires_at")
    .eq("recipient_id", user.id).eq("signal_type", "offer")
    .gt("expires_at", new Date().toISOString()).order("created_at", { ascending: true }).limit(20);
  if (error) {
    console.warn("Could not load pending P2P offers", error);
    return;
  }
  for (const signal of data || []) await handleSignal(signal);
}
async function init() {
  if (!sb || !window.RTCPeerConnection || !window.crypto?.randomUUID) return;
  const { data, error } = await sb.auth.getUser();
  user = data?.user || null;
  if (error || !user) return;
  // Expired signaling metadata is removed by participants; media bytes are never stored here.
  const cleanup = await sb.rpc("cleanup_expired_p2p_media_signals");
  if (cleanup.error) console.warn("Expired P2P signaling cleanup was unavailable", cleanup.error);
  sb.channel("nextgen-p2p-incoming-" + user.id)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "p2p_media_signals", filter: "recipient_id=eq." + user.id },
      (payload) => handleSignal(payload.new))
    .subscribe();
  sb.channel("nextgen-p2p-outgoing-" + user.id)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "p2p_media_signals", filter: "sender_id=eq." + user.id },
      (payload) => handleSignal(payload.new))
    .subscribe();
  await loadPendingOffers();
  $("p2p-send-button")?.addEventListener("click", () => $("p2p-file-input")?.click());
  $("p2p-file-input")?.addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !activeConversation) return;
    if (!/^image\//.test(file.type) && !/^video\//.test(file.type)) {
      showStatus("Only image and video files are supported.", "error");
      return;
    }
    if (file.size < 1 || file.size > MAX_FILE_BYTES) {
      showStatus("Choose a file smaller than or equal to 100 MB.", "error");
      return;
    }
    if (!activeRecipients.length) {
      showStatus("No other active conversation members are available.", "error");
      return;
    }
    showStatus("Starting direct peer-to-peer transfer…");
    try {
      await Promise.all(activeRecipients.map((recipientId) =>
        sendFileToRecipient(file, recipientId, activeConversation)));
      showStatus("Direct transfer offer sent. Sender must stay online until transfer completes.");
    } catch (error) {
      showStatus(error.message || "Could not start the direct transfer.", "error");
    }
  });
}
window.addEventListener("nextgen:conversation-open", async (event) => {
  activeConversation = event.detail?.conversationId || null;
  activeRecipients = Array.isArray(event.detail?.recipientIds) ? event.detail.recipientIds : [];
});
window.addEventListener("online", loadPendingOffers);
init().catch((error) => console.error("NEXTGEN P2P media initialization failed", error));
