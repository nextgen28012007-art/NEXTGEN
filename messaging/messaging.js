import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const sb = cfg.url && cfg.publishableKey ? createClient(cfg.url, cfg.publishableKey) : null;
const $ = (id) => document.getElementById(id);
const PAGE_SIZE = 50;
let user = null;
let activeConversation = null;
let activeConversationInfo = null;
let groupMode = false;
const selectedGroupMembers = new Map();
let activeGroupMembers = new Map();
let currentGroupRole = null;
let activeChannel = null;
let loadingConversationId = null;
let oldestMessage = null;
let hasOlderMessages = false;
let historyLoading = false;
let searchTimer = null;
let searchSequence = 0;
let conversationLoadSequence = 0;
let historyLoadSequence = 0;
let toastTimer = null;
let inboxChannel = null;
const pendingRealtimeMessages = new Map();
const startingConversations = new Set();

function toast(message) {
  const el = $("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove("show"), 2800);
}
function node(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
}
function initials(name) {
  return (name || "U").trim().slice(0, 1).toUpperCase();
}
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
  $("user-search").disabled = true;
  $("refresh-conversations").disabled = true;
  $("group-mode-toggle").disabled = true;
  $("create-group-button").disabled = true;
  $("conversation-list").replaceChildren(node("p", "muted", "Sign in to view your conversations."));
}
function showMessageError(message) {
  $("messages").replaceChildren(node("p", "muted", message));
  $("load-older-messages").hidden = true;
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
  const savedConversationId = sessionStorage.getItem("nextgen:last-open-conversation:" + user.id);
  if (savedConversationId) {
    const { data: conversations, error: restoreError } = await sb.rpc("list_direct_conversations");
    const savedConversation = !restoreError
      ? (conversations || []).find((item) => item.conversation_id === savedConversationId)
      : null;
    if (savedConversation) await openConversation(savedConversationId, savedConversation);
    else sessionStorage.removeItem("nextgen:last-open-conversation:" + user.id);
  }
  inboxChannel = sb.channel("direct-message-inbox-" + user.id)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "direct_messages" }, () => {
      window.clearTimeout(window.__nextgenInboxRefresh);
      window.__nextgenInboxRefresh = window.setTimeout(loadConversations, 180);
    })
    .subscribe();
}
async function searchUsers() {
  const query = $("user-search").value.trim();
  const root = $("search-results");
  const sequence = ++searchSequence;
  root.replaceChildren();
  if (query.length < 2 || !sb || !user) return;
  root.append(node("p", "muted", "Searching…"));
  try {
    const { data, error } = await sb.rpc("search_direct_message_users", { p_query: query });
    if (sequence !== searchSequence) return;
    root.replaceChildren();
    if (error) {
      root.append(node("p", "muted", "User search is unavailable. Please refresh and try again."));
      return;
    }
    if (!data?.length) {
      root.append(node("p", "muted", "No matching NEXTGEN users found."));
      return;
    }
    data.forEach((person) => {
      const button = node("button", "user-result");
      button.type = "button";
      button.dataset.userId = person.user_id;
      const avatar = node("span", "avatar", initials(person.display_name));
      const copy = node("span", "person-copy");
      copy.append(
        node("strong", "", person.display_name || "NEXTGEN user"),
        node("small", "", person.username ? "@" + person.username : "NEXTGEN user")
      );
      button.append(avatar, copy);
      button.classList.toggle("selected", groupMode && selectedGroupMembers.has(person.user_id));
      button.addEventListener("click", () => {
        if (groupMode) {
          if (selectedGroupMembers.has(person.user_id)) selectedGroupMembers.delete(person.user_id);
          else selectedGroupMembers.set(person.user_id, person);
          button.classList.toggle("selected", selectedGroupMembers.has(person.user_id));
          renderGroupSelection();
        } else startConversation(person, button);
      });
      root.append(button);
    });
  } catch (error) {
    if (sequence === searchSequence) {
      root.replaceChildren(node("p", "muted", "Search failed. Check your connection and try again."));
    }
    console.error("NEXTGEN Messaging user search failed", error);
  }
}
function renderGroupSelection() {
  const count = selectedGroupMembers.size;
  $("group-selection-count").textContent = count + " selected — choose at least 2 other members.";
  $("create-group-button").disabled = count < 2 || count > 49;
}
function setGroupMode(enabled) {
  groupMode = enabled;
  selectedGroupMembers.clear();
  $("group-creator").hidden = !enabled;
  $("group-name").value = "";
  $("search-results").replaceChildren();
  $("group-mode-toggle").textContent = enabled ? "Cancel Group" : "Create Group";
  if (enabled) toast("Search for users, then tap each result to select group members.");
  else toast("Group creation cancelled.");
  renderGroupSelection();
  if (enabled && $("user-search").value.trim().length >= 2) searchUsers();
}
async function createGroupConversation() {
  const name = $("group-name").value.trim();
  const ids = [...selectedGroupMembers.keys()];
  if (!name || name.length > 60 || ids.length < 2 || ids.length > 49) {
    toast("Enter a group name and select at least 2 members.");
    return;
  }
  const button = $("create-group-button");
  button.disabled = true;
  try {
    const { data, error } = await sb.rpc("create_group_conversation", {
      p_group_name: name, p_member_ids: ids
    });
    if (error || !data) throw error || new Error("Group creation returned no conversation.");
    setGroupMode(false);
    $("user-search").value = "";
    $("search-results").replaceChildren();
    await loadConversations();
    await openConversation(data, { display_name: name, conversation_type: "group" });
    toast("Group created.");
  } catch (error) {
    console.error("NEXTGEN group creation failed", error);
    toast(error?.message || "Could not create the group. Please try again.");
  } finally {
    renderGroupSelection();
  }
}
async function loadGroupMembers(conversationId) {
  activeGroupMembers = new Map();
  currentGroupRole = null;
  const { data, error } = await sb.rpc("list_group_members", { p_conversation_id: conversationId });
  if (error) {
    console.error("NEXTGEN group members failed to load", error);
    $("thread-handle").textContent = "Group conversation";
    return;
  }
  (data || []).forEach((member) => {
    activeGroupMembers.set(member.user_id, member);
    if (member.user_id === user.id) currentGroupRole = member.member_role;
  });
  $("thread-handle").textContent = "Group · " + activeGroupMembers.size + " members";
  $("rename-group-button").hidden = !["owner", "admin"].includes(currentGroupRole);
  $("leave-group-button").hidden = false;
}
async function leaveActiveGroup() {
  if (!activeConversation || activeConversationInfo?.conversation_type !== "group") return;
  if (!window.confirm("Leave this group? You will no longer receive new messages.")) return;
  const { error } = await sb.rpc("leave_group_conversation", { p_conversation_id: activeConversation });
  if (error) { toast("Could not leave the group."); return; }
  const previous = activeChannel;
  activeChannel = null;
  if (previous) await sb.removeChannel(previous);
  activeConversation = null;
  sessionStorage.removeItem("nextgen:last-open-conversation:" + user.id);
  activeConversationInfo = null;
  $("thread-view").hidden = true;
  $("thread-empty").hidden = false;
  $("leave-group-button").hidden = true;
  $("rename-group-button").hidden = true;
  await loadConversations();
  toast("You left the group.");
}
async function renameActiveGroup() {
  if (!activeConversation || !["owner", "admin"].includes(currentGroupRole)) return;
  const nextName = window.prompt("New group name", activeConversationInfo?.display_name || "");
  if (nextName === null) return;
  const name = nextName.trim();
  if (!name || name.length > 60) { toast("Group name must be 1 to 60 characters."); return; }
  const { error } = await sb.rpc("rename_group_conversation", {
    p_conversation_id: activeConversation, p_group_name: name
  });
  if (error) { toast("Could not rename the group."); return; }
  activeConversationInfo.display_name = name;
  $("thread-name").textContent = name;
  await loadConversations();
  toast("Group renamed.");
}
async function startConversation(person, button) {
  if (!sb || !user || startingConversations.has(person.user_id)) return;
  startingConversations.add(person.user_id);
  if (button) button.disabled = true;
  try {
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
    await openConversation(data, { ...person, conversation_type: "direct" });
  } catch (error) {
    console.error("NEXTGEN Messaging conversation creation failed", error);
    toast("Could not start the conversation. Check your connection.");
  } finally {
    startingConversations.delete(person.user_id);
    if (button) button.disabled = false;
  }
}
async function loadConversations() {
  if (!sb || !user) return;
  const sequence = ++conversationLoadSequence;
  const list = $("conversation-list");
  list.replaceChildren(node("p", "muted", "Loading conversations…"));
  try {
    const { data, error } = await sb.rpc("list_direct_conversations");
    if (sequence !== conversationLoadSequence) return;
    list.replaceChildren();
    if (error) {
      list.append(node("p", "muted", "Conversations could not be loaded. Refresh and try again."));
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
      button.dataset.conversationId = item.conversation_id;
      button.append(node("span", "avatar", item.conversation_type === "group" ? "G" : initials(item.display_name)));
      const copy = node("span", "person-copy");
      copy.append(
        node("strong", "", item.display_name || "NEXTGEN user"),
        node("span", "preview", item.last_message || "Start a conversation")
      );
      button.append(copy);
      if (item.conversation_type === "group") button.append(node("small", "group-tag", "GROUP"));
      const unread = Number(item.unread_count) || 0;
      if (unread > 0) button.append(node("span", "unread-count", unread > 99 ? "99+" : String(unread)));
      button.addEventListener("click", () => openConversation(item.conversation_id, item));
      list.append(button);
    });
  } catch (error) {
    if (sequence === conversationLoadSequence) {
      list.replaceChildren(node("p", "muted", "Conversations could not be loaded. Check your connection."));
      $("conversation-count").textContent = "0";
    }
    console.error("NEXTGEN Messaging conversation list failed", error);
  }
}
async function openConversation(id, person) {
  activeConversation = id;
  sessionStorage.setItem("nextgen:last-open-conversation:" + user.id, id);
  activeConversationInfo = (person && typeof person === "object") ? person : (activeConversationInfo || {});
  const sequence = ++historyLoadSequence;
  if (activeChannel) {
    const previous = activeChannel;
    activeChannel = null;
    await sb.removeChannel(previous);
  }
  if (activeConversation !== id || sequence !== historyLoadSequence) return;

  $("thread-empty").hidden = true;
  $("thread-view").hidden = false;
  $("thread-view").dataset.realtime = "connecting";
  $("thread-name").textContent = activeConversationInfo.display_name || "NEXTGEN user";
  $("thread-handle").textContent = activeConversationInfo.username ? "@" + activeConversationInfo.username : "Conversation";
  $("leave-group-button").hidden = true;
  $("rename-group-button").hidden = true;
  if (activeConversationInfo.conversation_type === "group") await loadGroupMembers(id);
  $("messages").replaceChildren(node("p", "muted", "Connecting to conversation…"));
  $("load-older-messages").hidden = true;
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
        if (payload.new.sender_id !== user.id) markConversationRead(id);
      }
      loadConversations();
    })
    .subscribe((state) => {
      if (activeConversation !== id) return;
      if (state === "SUBSCRIBED") {
        $("thread-view").dataset.realtime = "connected";
      } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT" || state === "CLOSED") {
        $("thread-view").dataset.realtime = "disconnected";
        toast("Live updates disconnected. Use Refresh to reconnect.");
      }
    });

  const recipientIds = activeConversationInfo?.conversation_type === "group"
    ? [...activeGroupMembers.keys()].filter((memberId) => memberId !== user.id)
    : [activeConversationInfo?.other_user_id || activeConversationInfo?.user_id].filter(Boolean);
  window.dispatchEvent(new CustomEvent("nextgen:conversation-open", { detail: { conversationId: id, recipientIds } }));
  await loadMessages(id);
  await markConversationRead(id);
  await loadConversations();
}
async function markConversationRead(conversationId) {
  if (!sb || !user || !conversationId) return;
  const { error } = await sb.from("direct_conversation_reads").upsert({
    conversation_id: conversationId,
    user_id: user.id,
    last_read_at: new Date().toISOString()
  }, { onConflict: "conversation_id,user_id" });
  if (error) console.error("Could not update conversation read state", error);
}

function makeMessage(message) {
  const item = node("article", "message" + (message.sender_id === user.id ? " mine" : ""));
  item.dataset.messageId = message.id;
  if (activeConversationInfo?.conversation_type === "group") {
    const member = activeGroupMembers.get(message.sender_id);
    item.append(node("small", "message-sender", member?.display_name || "Group member"));
  }
  item.append(node("span", "", message.body));
  const date = new Date(message.created_at);
  item.append(node("time", "", Number.isNaN(date.getTime()) ? "" : date.toLocaleString()));
  return item;
}
function appendMessage(message) {
  const root = $("messages");
  if (root.querySelector('[data-message-id="' + message.id + '"]')) return;
  const empty = root.querySelector(".messages-empty");
  if (empty) empty.remove();
  root.append(makeMessage(message));
  root.scrollTop = root.scrollHeight;
}
async function loadMessages(conversationId = activeConversation) {
  if (!conversationId || !sb) return;
  const sequence = ++historyLoadSequence;
  loadingConversationId = conversationId;
  oldestMessage = null;
  hasOlderMessages = false;
  $("load-older-messages").hidden = true;
  $("messages").replaceChildren(node("p", "muted", "Loading messages…"));
  try {
    const { data, error } = await sb.from("direct_messages")
      .select("id,conversation_id,sender_id,body,created_at")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(PAGE_SIZE);
    if (conversationId !== activeConversation || sequence !== historyLoadSequence) return;
    const root = $("messages");
    root.replaceChildren();
    if (error) {
      showMessageError("Messages could not be loaded. Check your connection and conversation access.");
      loadingConversationId = null;
      pendingRealtimeMessages.delete(conversationId);
      return;
    }
    const chronological = [...(data || [])].reverse();
    if (!chronological.length) {
      const empty = node("p", "muted messages-empty", "No messages yet. Send the first message.");
      root.append(empty);
    } else {
      chronological.forEach((message) => root.append(makeMessage(message)));
      root.scrollTop = root.scrollHeight;
      oldestMessage = data[data.length - 1];
    }
    hasOlderMessages = (data || []).length === PAGE_SIZE;
    $("load-older-messages").hidden = !hasOlderMessages;
    loadingConversationId = null;
    const pending = pendingRealtimeMessages.get(conversationId) || [];
    pendingRealtimeMessages.delete(conversationId);
    pending.forEach(appendMessage);
  } catch (error) {
    if (conversationId === activeConversation && sequence === historyLoadSequence) {
      showMessageError("Messages could not be loaded. Check your connection and try again.");
      loadingConversationId = null;
      pendingRealtimeMessages.delete(conversationId);
    }
    console.error("NEXTGEN Messaging history load failed", error);
  }
}
async function loadOlderMessages() {
  if (!sb || !activeConversation || !oldestMessage || !hasOlderMessages || historyLoading) return;
  const conversationId = activeConversation;
  const cursor = oldestMessage;
  historyLoading = true;
  const button = $("load-older-messages");
  button.disabled = true;
  const root = $("messages");
  const previousHeight = root.scrollHeight;
  const previousTop = root.scrollTop;
  try {
    const filter = "created_at.lt." + cursor.created_at +
      ",and(created_at.eq." + cursor.created_at + ",id.lt." + cursor.id + ")";
    const { data, error } = await sb.from("direct_messages")
      .select("id,conversation_id,sender_id,body,created_at")
      .eq("conversation_id", conversationId)
      .or(filter)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(PAGE_SIZE);
    if (conversationId !== activeConversation) return;
    if (error) throw error;
    const page = [...(data || [])].reverse();
    const fragment = document.createDocumentFragment();
    page.forEach((message) => {
      if (!root.querySelector('[data-message-id="' + message.id + '"]')) {
        fragment.append(makeMessage(message));
      }
    });
    root.prepend(fragment);
    if (data?.length) oldestMessage = data[data.length - 1];
    hasOlderMessages = (data || []).length === PAGE_SIZE;
    button.hidden = !hasOlderMessages;
    root.scrollTop = root.scrollHeight - previousHeight + previousTop;
  } catch (error) {
    console.error("NEXTGEN Messaging older history load failed", error);
    toast("Older messages could not be loaded. Try again.");
  } finally {
    historyLoading = false;
    button.disabled = false;
  }
}
$("send-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const input = $("message-input");
  const body = input.value.trim();
  if (!sb || !user || !body || !activeConversation) return;
  if (body.length > 4000) {
    toast("Messages can contain up to 4,000 characters.");
    return;
  }
  const conversationId = activeConversation;
  const button = $("send-button");
  button.disabled = true;
  try {
    const { data, error } = await sb.from("direct_messages")
      .insert({ conversation_id: conversationId, body })
      .select("id,conversation_id,sender_id,body,created_at")
      .single();
    if (error) throw error;
    if (input.value.trim() === body) input.value = "";
    if (data && activeConversation === conversationId) appendMessage(data);
    await loadConversations();
  } catch (error) {
    console.error("NEXTGEN Messaging send failed", error);
    toast("Message not sent. Check your connection and conversation access.");
  } finally {
    button.disabled = false;
  }
});
$("user-search").addEventListener("input", () => {
  searchSequence += 1;
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(searchUsers, 300);
});
$("refresh-conversations").addEventListener("click", async () => {
  if (!sb || !user) return;
  await loadConversations();
  if (activeConversation) {
    if (activeChannel) {
      const previous = activeChannel;
      activeChannel = null;
      await sb.removeChannel(previous);
    }
    const current = activeConversation;
    const listItem = { ...(activeConversationInfo || {}), display_name: $("thread-name").textContent, username: $("thread-handle").textContent.replace(/^@/, "") };
    await openConversation(current, listItem);
  }
});
$("load-older-messages").addEventListener("click", loadOlderMessages);
$("group-mode-toggle").addEventListener("click", () => setGroupMode(!groupMode));
$("create-group-button").addEventListener("click", createGroupConversation);
$("leave-group-button").addEventListener("click", leaveActiveGroup);
$("rename-group-button").addEventListener("click", renameActiveGroup);

if (sb) {
  sb.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT" && user && !session?.user) {
      user = null;
      location.replace("../account/auth.html");
    }
  });
}
init().catch((error) => {
  console.error("NEXTGEN Messaging initialization failed", error);
  toast("Messaging could not be initialized.");
});
