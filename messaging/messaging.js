import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const sb = cfg.url && cfg.publishableKey ? createClient(cfg.url, cfg.publishableKey) : null;
const $ = (id) => document.getElementById(id);
let user = null;
let activeConversation = null;
let activeChannel = null;
let loadingConversationId = null;
const pendingRealtimeMessages = new Map();
let searchTimer = null;
let searchSequence = 0;

const toast = (message) => {
  const el = $("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  window.setTimeout(() => el.classList.remove("show"), 2800);
};
const node = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
};
const initials = (name) => (name || "U").trim().slice(0, 1).toUpperCase();

function showSignInRequired() {
  $("thread-view").hidden = true;
  $("thread-empty").hidden = false;
  $("thread-empty").replaceChildren(
    node("h2", "", "Sign in required"),
    node("p", "", "Please sign in to use NEXTGEN Messaging.")
  );
  const link = node("a", "back-link", "Go to sign in");
  link.href = "../account/auth.html";
  $("thread-empty").append(link);
}
async function init() {
  if (!sb) {
    $("thread-empty").textContent = "NEXTGEN account configuration is missing.";
    return;
  }
  const { data, error } = await sb.auth.getUser();
  user = data?.user || null;
  if (error || !user) {
    showSignInRequired();
    return;
  }
  await loadConversations();
}
async function searchUsers() {
  const query = $("user-search").value.trim();
  const root = $("search-results");
  const sequence = ++searchSequence;
  root.replaceChildren();
  if (query.length < 2 || !sb || !user) return;
  root.append(node("p", "muted", "Searching…"));
  const { data, error } = await sb.rpc("search_direct_message_users", { p_query: query });
  if (sequence !== searchSequence) return;
  root.replaceChildren();
  if (error) {
    root.append(node("p", "muted", "User search is unavailable. Apply the reviewed Messaging migration first."));
    return;
  }
  if (!data?.length) {
    root.append(node("p", "muted", "No matching NEXTGEN users found."));
    return;
  }
  data.forEach((person) => {
    const button = node("button", "user-result");
    button.type = "button";
    const avatar = node("span", "avatar", initials(person.display_name));
    const copy = node("span", "person-copy");
    copy.append(
      node("strong", "", person.display_name),
      node("small", "", person.username ? "@" + person.username : "NEXTGEN user")
    );
    button.append(avatar, copy);
    button.addEventListener("click", () => startConversation(person));
    root.append(button);
  });
}
async function startConversation(person) {
  const { data, error } = await sb.rpc("create_direct_conversation", {
    p_target_user_id: person.user_id
  });
  if (error || !data) {
    toast("Could not start the conversation. Please try again.");
    return;
  }
  $("user-search").value = "";
  $("search-results").replaceChildren();
  await loadConversations();
  await openConversation(data, person);
}
async function loadConversations() {
  const { data, error } = await sb.rpc("list_direct_conversations");
  const list = $("conversation-list");
  list.replaceChildren();
  if (error) {
    list.append(node("p", "muted", "Messaging database is not ready. Apply the reviewed migration first."));
    $("conversation-count").textContent = "0";
    return;
  }
  $("conversation-count").textContent = String(data?.length || 0);
  if (!data?.length) {
    list.append(node("p", "muted", "No conversations yet. Search for a user above to start one."));
    return;
  }
  data.forEach((item) => {
    const button = node("button", "conversation-item" +
      (activeConversation === item.conversation_id ? " active" : ""));
    button.type = "button";
    button.append(node("span", "avatar", initials(item.display_name)));
    const copy = node("span", "person-copy");
    copy.append(
      node("strong", "", item.display_name),
      node("span", "preview", item.last_message || "Start a conversation")
    );
    button.append(copy);
    button.addEventListener("click", () => openConversation(item.conversation_id, item));
    list.append(button);
  });
}
async function openConversation(id, person) {
  const previousConversation = activeConversation;
  activeConversation = id;
  if (previousConversation && previousConversation !== id) {
    pendingRealtimeMessages.delete(previousConversation);
  }
  if (activeChannel) {
    await sb.removeChannel(activeChannel);
    activeChannel = null;
  }
  $("thread-empty").hidden = true;
  $("thread-view").hidden = false;
  $("thread-view").dataset.realtime = "connecting";
  $("thread-name").textContent = person.display_name || "NEXTGEN user";
  $("thread-handle").textContent = person.username ? "@" + person.username : "Private conversation";
  if (activeConversation !== id) return;
  loadingConversationId = id;
  pendingRealtimeMessages.delete(id);
  activeChannel = sb.channel("direct-messages-" + id)
    .on("postgres_changes", {
      event: "INSERT",
      schema: "public",
      table: "direct_messages",
      filter: "conversation_id=eq." + id
    }, (payload) => {
      if (payload.new?.conversation_id !== activeConversation) return;
      if (loadingConversationId === id) {
        const pending = pendingRealtimeMessages.get(id) || [];
        pending.push(payload.new);
        pendingRealtimeMessages.set(id, pending);
      } else {
        appendMessage(payload.new);
      }
      loadConversations();
    })
    .subscribe((state) => {
      if (activeConversation !== id) return;
      if (state === "SUBSCRIBED") {
        $("thread-view").dataset.realtime = "connected";
      } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
        $("thread-view").dataset.realtime = "disconnected";
        toast("Live message updates disconnected. Use Refresh to reload.");
      }
    });
  await loadMessages(id);
  await loadConversations();
}
function appendMessage(message) {
  const root = $("messages");
  if (root.querySelector('[data-message-id="' + message.id + '"]')) return;
  const item = node("article", "message" + (message.sender_id === user.id ? " mine" : ""));
  item.dataset.messageId = message.id;
  item.append(node("span", "", message.body));
  item.append(node("time", "", new Date(message.created_at).toLocaleString()));
  root.append(item);
  root.scrollTop = root.scrollHeight;
}
async function loadMessages(conversationId = activeConversation) {
  const root = $("messages");
  root.replaceChildren(node("p", "muted", "Loading messages…"));
  const { data, error } = await sb.from("direct_messages")
    .select("id,conversation_id,sender_id,body,created_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .limit(300);
  if (conversationId !== activeConversation) return;
  root.replaceChildren();
  if (error) {
    root.append(node("p", "muted", "Messages could not be loaded. Check conversation access and migration status."));
    if (loadingConversationId === conversationId) loadingConversationId = null;
    pendingRealtimeMessages.delete(conversationId);
    return;
  }
  if (!data?.length) root.append(node("p", "muted", "No messages yet. Send the first message."));
  (data || []).forEach(appendMessage);
  if (loadingConversationId === conversationId) {
    loadingConversationId = null;
    const pending = pendingRealtimeMessages.get(conversationId) || [];
    pendingRealtimeMessages.delete(conversationId);
    pending.forEach(appendMessage);
  }
}
$("send-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const body = $("message-input").value.trim();
  if (!sb || !user || !body || !activeConversation) return;
  const conversationId = activeConversation;
  const button = $("send-button");
  button.disabled = true;
  const { data, error } = await sb.from("direct_messages")
    .insert({ conversation_id: conversationId, body })
    .select("id,conversation_id,sender_id,body,created_at")
    .single();
  button.disabled = false;
  if (error) {
    toast("Message not sent. Check your connection and conversation access.");
    return;
  }
  $("message-input").value = "";
  if (data && activeConversation === conversationId) appendMessage(data);
  await loadConversations();
});
$("user-search").addEventListener("input", () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(searchUsers, 300);
});
$("refresh-conversations").addEventListener("click", async () => {
  if (!sb || !user) return;
  await loadConversations();
  if (activeConversation) await loadMessages(activeConversation);
});
if (sb) {
  // Supabase emits INITIAL_SESSION with a null session for signed-out visitors.
  // Do not redirect on that initial event: keep the public Messaging shell visible
  // and let init() show the sign-in-required state. Redirect only after a user
  // who was signed in explicitly signs out.
  sb.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT" && user && !session?.user) {
      location.replace("../account/auth.html");
    }
  });
}
init().catch((error) => {
  console.error("NEXTGEN Messaging initialization failed", error);
  toast("Messaging could not be initialized.");
});
