import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const sb = cfg.url && cfg.publishableKey ? createClient(cfg.url, cfg.publishableKey) : null;
const $ = (id) => document.getElementById(id);
let userId = null;
let realtimeChannel = null;
let loadSequence = 0;

function setStatus(message, error = false) {
  const node = $("notification-status");
  if (node) {
    node.textContent = message;
    node.dataset.state = error ? "error" : "success";
  }
}

function setInboxStatus(message, error = false) {
  const node = $("notification-inbox-status");
  if (node) {
    node.textContent = message;
    node.dataset.state = error ? "error" : "success";
  }
}

function renderNotifications(rows) {
  const host = $("notification-list");
  const markAll = $("mark-all-read");
  host.replaceChildren();

  const unread = rows.filter((item) => !item.read_at).length;
  if (markAll) markAll.disabled = unread === 0;

  if (!rows.length) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "No notifications yet.";
    host.append(empty);
    return;
  }

  for (const item of rows) {
    const card = document.createElement("article");
    card.className = "panel notification-card";
    card.dataset.notificationId = String(item.id);

    const heading = document.createElement("strong");
    heading.textContent = item.title;

    const body = document.createElement("p");
    body.className = "muted";
    body.textContent = item.body || "";

    const meta = document.createElement("small");
    meta.className = "muted";
    meta.textContent = item.category + " · " + new Date(item.created_at).toLocaleString() +
      (item.read_at ? " · Read" : " · Unread");

    card.append(heading, body, meta);
    if (!item.read_at) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Mark as read";
      button.addEventListener("click", () => markOneRead(item.id, button));
      card.append(button);
    }
    host.append(card);
  }
}

async function load() {
  if (!sb || !userId) return;
  const sequence = ++loadSequence;
  const host = $("notification-list");
  host.textContent = "Loading notifications…";

  const { data, error } = await sb
    .from("user_notifications")
    .select("id,category,title,body,read_at,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(40);

  if (sequence !== loadSequence) return;
  if (error) {
    host.textContent = "Notifications could not be loaded. Please refresh.";
    setInboxStatus(error.message, true);
    return;
  }
  renderNotifications(data || []);
  setInboxStatus((data || []).length ? "Your latest notifications are up to date." : "You're all caught up.");
}

async function markOneRead(id, button) {
  button.disabled = true;
  const { error } = await sb
    .from("user_notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", userId)
    .is("read_at", null);

  if (error) {
    button.disabled = false;
    setInboxStatus(error.message, true);
    return;
  }
  setInboxStatus("Notification marked as read.");
  await load();
}

async function markAllRead() {
  const button = $("mark-all-read");
  if (!button || button.disabled) return;
  button.disabled = true;
  const { error } = await sb
    .from("user_notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("read_at", null);

  if (error) {
    button.disabled = false;
    setInboxStatus(error.message, true);
    return;
  }
  setInboxStatus("All notifications marked as read.");
  await load();
}

async function loadPreferences() {
  const { data, error } = await sb
    .from("user_notification_preferences")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  let preferences = data;
  if (!preferences) {
    const result = await sb
      .from("user_notification_preferences")
      .insert({ user_id: userId })
      .select()
      .single();
    if (result.error) throw result.error;
    preferences = result.data;
  }

  $("security-alerts").checked = preferences.email_security_alerts;
  $("product-emails").checked = preferences.email_product_updates;
  $("in-app").checked = preferences.in_app_notifications;
}

async function savePreferences(event) {
  event.preventDefault();
  const values = {
    user_id: userId,
    email_security_alerts: $("security-alerts").checked,
    email_product_updates: $("product-emails").checked,
    in_app_notifications: $("in-app").checked,
    updated_at: new Date().toISOString()
  };
  const { error } = await sb
    .from("user_notification_preferences")
    .upsert(values, { onConflict: "user_id" });

  if (error) {
    setStatus(error.message, true);
    return;
  }
  setStatus("Notification preferences saved.");
  await sb.from("account_activity").insert({
    user_id: userId,
    action_code: "settings.updated",
    details: { setting: "notification_preferences" }
  });
}

function subscribeToUpdates() {
  if (!sb || !userId) return;
  realtimeChannel = sb
    .channel("user-notifications-" + userId)
    .on("postgres_changes", {
      event: "*",
      schema: "public",
      table: "user_notifications",
      filter: "user_id=eq." + userId
    }, () => load())
    .subscribe();
}

async function init() {
  if (!sb) {
    setStatus("Account configuration is unavailable.", true);
    return;
  }
  const { data, error } = await sb.auth.getUser();
  if (error || !data?.user) {
    location.href = "auth.html";
    return;
  }
  userId = data.user.id;

  try {
    await loadPreferences();
    setStatus("Preferences loaded.");
  } catch (error) {
    setStatus(error?.message || "Preferences could not be loaded.", true);
  }

  $("notification-form").addEventListener("submit", savePreferences);
  $("refresh-notifications").addEventListener("click", load);
  $("mark-all-read").addEventListener("click", markAllRead);

  await load();
  subscribeToUpdates();

  sb.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") location.href = "auth.html";
  });
}

init();
