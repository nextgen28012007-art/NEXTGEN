import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.0/+esm";

const config = window.NEXTGEN_USER_PANEL_CONFIG || {};
const db = createClient(config.supabaseUrl, config.supabasePublishableKey);
const $ = selector => document.querySelector(selector);
const inbox = $("#inbox"), thread = $("#thread"), messages = $("#message-list");
const PAGE_SIZE = 40;
let me = null, active = null, activePartner = null, channel = null;
let oldest = null, hasOlder = false, loadingMessages = false, inboxRows = [];

const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[char]));
const say = (message, success = false) => {
  $("#message-status").textContent = message;
  $("#message-status").classList.toggle("success", success);
};
const formatDate = value => new Date(value).toLocaleString();

async function loadInbox() {
  const { data, error } = await db.rpc("list_direct_conversations");
  if (error) throw error;
  inboxRows = data || [];
  renderInbox();
}
function renderInbox() {
  const query = ($("#conversation-search")?.value || "").trim().toLowerCase();
  const rows = inboxRows.filter(row =>
    [row.display_name, row.username, row.last_message].some(value => String(value || "").toLowerCase().includes(query))
  );
  inbox.replaceChildren();
  if (!rows.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = inboxRows.length ? "No conversations match your search." : "No conversations yet. Search for a NEXTGEN member to start a private conversation.";
    inbox.append(empty);
    return;
  }
  for (const row of rows) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "post-card message-inbox-item";
    button.innerHTML = '<strong>'+esc(row.display_name || "NEXTGEN member")+'</strong><div class="post-meta">'+esc(row.username ? "@"+row.username : "Member")+' · '+esc(row.last_message || "No messages yet")+'</div>' +
      (Number(row.unread_count) > 0 ? '<span class="message-unread">'+Number(row.unread_count)+' unread</span>' : "");
    button.addEventListener("click", () => openConversation(row.conversation_id, row.other_user_id, row.display_name));
    inbox.append(button);
  }
}

async function searchMembers(query) {
  const results = $("#new-message-results");
  if (query.trim().length < 2) {
    results.innerHTML = '<div class="empty">Enter at least 2 characters.</div>';
    return;
  }
  results.innerHTML = '<div class="loading">Searching…</div>';
  const { data, error } = await db.rpc("search_direct_message_users", { p_query: query.trim() });
  if (error) throw error;
  if (!data?.length) {
    results.innerHTML = '<div class="empty">No available members found.</div>';
    return;
  }
  results.innerHTML = data.map(person =>
    '<article class="post-card message-person"><div><strong>'+esc(person.display_name || "NEXTGEN member")+'</strong><div class="post-meta">'+esc(person.username ? "@"+person.username : "")+'</div></div><button type="button" class="primary" data-start-chat="'+esc(person.user_id)+'" data-name="'+esc(person.display_name || "Conversation")+'">Message</button></article>'
  ).join("");
}

async function startConversation(userId, name) {
  say("Opening private conversation…");
  const { data, error } = await db.rpc("create_direct_conversation", { p_target_user_id: userId });
  if (error) throw error;
  await loadInbox();
  await openConversation(data, userId, name);
  say("", true);
}

function renderMessage(message) {
  const mine = message.sender_id === me;
  return '<article class="message-bubble '+(mine ? "mine" : "received")+'" data-message="'+esc(message.id)+'">' +
    '<div class="post-meta">'+(mine ? "You" : "Member")+' · '+esc(formatDate(message.created_at))+'</div>' +
    '<p class="post-body">'+esc(message.body)+'</p>' +
    (!mine ? '<button type="button" class="quiet-button" data-report-message>Report message</button>' : "") +
    '</article>';
}

async function updateReadMarker() {
  const now = new Date().toISOString();
  const { data, error } = await db.from("direct_conversation_reads")
    .select("conversation_id").eq("conversation_id", active).eq("user_id", me).maybeSingle();
  if (error) throw error;
  const result = data
    ? await db.from("direct_conversation_reads").update({ last_read_at: now }).eq("conversation_id", active).eq("user_id", me)
    : await db.from("direct_conversation_reads").insert({ conversation_id: active, user_id: me, last_read_at: now });
  if (result.error) throw result.error;
}

async function loadMessages(reset = true) {
  if (!active || loadingMessages) return;
  loadingMessages = true;
  const previousHeight = messages.scrollHeight;
  const previousTop = messages.scrollTop;
  try {
    let query = db.from("direct_messages")
      .select("id,sender_id,body,created_at")
      .eq("conversation_id", active)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(PAGE_SIZE);
    if (!reset && oldest) {
      query = query.or('created_at.lt.'+oldest.created_at+',and(created_at.eq.'+oldest.created_at+',id.lt.'+oldest.id+')');
    }
    const { data, error } = await query;
    if (error) throw error;
    const rows = data || [];
    hasOlder = rows.length === PAGE_SIZE;
    if (rows.length) oldest = { created_at: rows[rows.length - 1].created_at, id: rows[rows.length - 1].id };
    const ordered = rows.slice().reverse();
    if (reset) {
      messages.innerHTML = ordered.map(renderMessage).join("");
    } else if (ordered.length) {
      messages.insertAdjacentHTML("afterbegin", ordered.map(renderMessage).join(""));
      messages.scrollTop = messages.scrollHeight - previousHeight + previousTop;
    }
    $("#load-older-messages").hidden = !hasOlder;
    if (reset) {
      messages.scrollTop = messages.scrollHeight;
      await updateReadMarker();
    }
  } catch (error) {
    say(error.message || "Messages could not be loaded.");
    if (reset) messages.innerHTML = '<div class="empty">Messages could not be loaded. Try again.</div>';
  } finally {
    loadingMessages = false;
  }
}

async function openConversation(id, partnerId, name) {
  active = id;
  activePartner = partnerId;
  oldest = null;
  hasOlder = false;
  inbox.hidden = true;
  $("#new-message-panel").hidden = true;
  thread.hidden = false;
  $("#thread-title").textContent = name || "Conversation";
  $("#block-conversation").hidden = !partnerId;
  messages.innerHTML = '<div class="loading">Loading messages…</div>';
  await loadMessages(true);
  if (channel) await db.removeChannel(channel);
  channel = db.channel("direct-"+id)
    .on("postgres_changes", { event:"INSERT", schema:"public", table:"direct_messages", filter:"conversation_id=eq."+id }, async payload => {
      if (payload.new?.conversation_id !== active) return;
      await loadMessages(true);
      await loadInbox();
    }).subscribe();
}

async function submitMessage(event) {
  event.preventDefault();
  const body = $("#message-body").value.trim();
  if (!body || !active) return;
  const button = $("#send-message");
  button.disabled = true;
  say("Sending…");
  try {
    const { error } = await db.from("direct_messages").insert({
      conversation_id: active, sender_id: me, body
    });
    if (error) throw error;
    $("#message-body").value = "";
    say("Message sent.", true);
    await loadMessages(true);
    await loadInbox();
  } catch (error) {
    say((error.message || "Message could not be sent.")+" Your text is still here; you can retry.");
  } finally {
    button.disabled = false;
  }
}

async function reportMessage(button) {
  const item = button.closest("[data-message]");
  const messageId = item?.dataset.message;
  const reason = prompt("Report reason: spam, harassment, hate, threats, or other", "spam");
  if (reason === null) return;
  const allowed = ["spam","harassment","hate","threats","other"];
  const normalized = reason.trim().toLowerCase();
  if (!allowed.includes(normalized)) { say("Choose a valid report reason."); return; }
  const details = (prompt("Optional details (up to 1,000 characters)", "") || "").trim();
  if (details.length > 1000) { say("Report details are limited to 1,000 characters."); return; }
  button.disabled = true;
  try {
    const { error } = await db.from("direct_message_reports").insert({
      message_id: messageId, conversation_id: active, reporter_id: me, reason: normalized, details
    });
    if (error) throw error;
    say("Message report submitted.", true);
  } catch (error) {
    say(error.code === "23505" ? "You have already reported this message." : (error.message || "Report could not be submitted."));
    button.disabled = false;
  }
}

async function blockPartner() {
  if (!activePartner || !confirm("Block this member? New messages and social connections will be prevented.")) return;
  const button = $("#block-conversation");
  button.disabled = true;
  try {
    const { error } = await db.from("user_blocks").insert({ blocker_id: me, blocked_id: activePartner });
    if (error) throw error;
    if (channel) await db.removeChannel(channel);
    channel = null; active = null; activePartner = null;
    thread.hidden = true; inbox.hidden = false;
    say("Member blocked. This conversation is no longer available.", true);
    await loadInbox();
  } catch (error) {
    say(error.message || "This member could not be blocked.");
  } finally { button.disabled = false; }
}

async function init() {
  if (!config.supabaseUrl || !config.supabasePublishableKey) throw new Error("NEXTGEN public configuration is missing.");
  const { data, error } = await db.auth.getSession();
  if (error) throw error;
  if (!data.session) { location.replace("../auth.html"); return; }
  me = data.session.user.id;

  $("#message-form").addEventListener("submit", submitMessage);
  $("#conversation-search").addEventListener("input", renderInbox);
  $("#new-message-toggle").addEventListener("click", () => {
    $("#new-message-panel").hidden = !$("#new-message-panel").hidden;
    if (!$("#new-message-panel").hidden) $("#new-member-query").focus();
  });
  $("#new-message-form").addEventListener("submit", async event => {
    event.preventDefault();
    try { await searchMembers($("#new-member-query").value); }
    catch (error) { $("#new-message-results").textContent = error.message || "Search failed."; }
  });
  $("#new-message-results").addEventListener("click", async event => {
    const button = event.target.closest("[data-start-chat]");
    if (!button) return;
    button.disabled = true;
    try { await startConversation(button.dataset.startChat, button.dataset.name); }
    catch (error) { say(error.message || "Conversation could not be opened."); button.disabled = false; }
  });
  $("#load-older-messages").addEventListener("click", () => loadMessages(false));
  $("#message-list").addEventListener("click", event => {
    const report = event.target.closest("[data-report-message]");
    if (report) reportMessage(report);
  });
  $("#block-conversation").addEventListener("click", blockPartner);
  $("#back-inbox").addEventListener("click", async () => {
    if (channel) await db.removeChannel(channel);
    channel = null; active = null; activePartner = null;
    thread.hidden = true; inbox.hidden = false;
    say("");
    await loadInbox();
  });
  await loadInbox();
  const conversation = new URLSearchParams(location.search).get("conversation");
  if (conversation) {
    const row = inboxRows.find(item => item.conversation_id === conversation);
    await openConversation(conversation, row?.other_user_id || null, row?.display_name || "Conversation");
  }
  const account = $("#account-toggle"), menu = $("#account-menu");
  account?.addEventListener("click", () => { menu.hidden = !menu.hidden; });
  $("#sign-out")?.addEventListener("click", async () => { await db.auth.signOut(); location.replace("../auth.html"); });
  $("#global-search")?.addEventListener("submit", event => {
    event.preventDefault();
    location.href = "../search/?q="+encodeURIComponent(new FormData(event.currentTarget).get("q") || "");
  });
  window.addEventListener("pagehide", () => { if (channel) db.removeChannel(channel); }, { once:true });
}

init().catch(error => {
  console.error("NEXTGEN Messaging initialization failed", error);
  say(error.message || "Messages could not load. Refresh and try again.");
});
