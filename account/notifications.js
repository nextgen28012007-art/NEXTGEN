import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm";

const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const sb = createClient(cfg.url, cfg.publishableKey);
const $ = id => document.getElementById(id);
let uid = null;

async function init() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) {
    location.href = "auth.html";
    return;
  }
  uid = user.id;

  let { data, error } = await sb.from("user_notification_preferences")
    .select("*").eq("user_id", uid).maybeSingle();
  if (error) {
    $("notification-status").textContent = error.message;
    return;
  }
  if (!data) {
    const result = await sb.from("user_notification_preferences")
      .insert({ user_id: uid }).select().single();
    if (result.error) {
      $("notification-status").textContent = result.error.message;
      return;
    }
    data = result.data;
  }

  $("security-alerts").checked = data.email_security_alerts;
  $("product-emails").checked = data.email_product_updates;
  $("in-app").checked = data.in_app_notifications;
  $("notification-status").textContent = "Preferences loaded.";
  await load();

  sb.channel("user-notifications-" + uid)
    .on("postgres_changes", {
      event: "INSERT",
      schema: "public",
      table: "user_notifications",
      filter: "user_id=eq." + uid
    }, async () => {
      await load();
      $("notification-status").textContent = "A new notification arrived.";
    })
    .subscribe(status => {
      if (status === "SUBSCRIBED") {
        $("notification-status").textContent = "Preferences loaded. Live notifications connected.";
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        $("notification-status").textContent = "Live updates are unavailable. Use Refresh to check again.";
      }
    });
}

async function load() {
  const { data, error } = await sb.from("user_notifications")
    .select("id,category,title,body,read_at,created_at")
    .eq("user_id", uid).order("created_at", { ascending: false }).limit(40);
  const host = $("notification-list");
  host.replaceChildren();
  if (error) {
    host.textContent = error.message;
    return;
  }
  if (!data?.length) {
    host.textContent = "No notifications yet.";
    return;
  }

  for (const item of data) {
    const card = document.createElement("article");
    card.className = "panel";
    const heading = document.createElement("strong");
    heading.textContent = item.title;
    const body = document.createElement("p");
    body.className = "muted";
    body.textContent = item.body;
    const meta = document.createElement("small");
    meta.className = "muted";
    meta.textContent = item.category + " · " + new Date(item.created_at).toLocaleString() +
      (item.read_at ? " · Read" : " · Unread");
    card.append(heading, body, meta);

    if (!item.read_at) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Mark as read";
      button.addEventListener("click", async () => {
        button.disabled = true;
        const { error: updateError } = await sb.from("user_notifications")
          .update({ read_at: new Date().toISOString() })
          .eq("id", item.id).eq("user_id", uid);
        if (updateError) {
          button.disabled = false;
          $("notification-status").textContent = updateError.message;
          return;
        }
        await load();
      });
      card.append(button);
    }
    host.append(card);
  }
}

$("notification-form").addEventListener("submit", async event => {
  event.preventDefault();
  const values = {
    user_id: uid,
    email_security_alerts: $("security-alerts").checked,
    email_product_updates: $("product-emails").checked,
    in_app_notifications: $("in-app").checked,
    updated_at: new Date().toISOString()
  };
  const { error } = await sb.from("user_notification_preferences")
    .upsert(values, { onConflict: "user_id" });
  $("notification-status").textContent = error
    ? error.message : "Notification preferences saved.";
  if (!error) {
    await sb.from("account_activity").insert({
      user_id: uid,
      action_code: "settings.updated",
      details: { setting: "notification_preferences" }
    });
  }
});

$("refresh-notifications").addEventListener("click", load);
init();
