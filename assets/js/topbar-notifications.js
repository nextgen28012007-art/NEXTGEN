import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const link = document.getElementById("notificationLink");
const badge = document.getElementById("notificationUnreadCount");
let client = null;
let userId = null;
let channel = null;
let countRequest = 0;

function showCount(count) {
  if (!badge) return;
  const safeCount = Number.isFinite(count) ? Math.max(0, count) : 0;
  badge.hidden = safeCount === 0;
  badge.textContent = safeCount > 99 ? "99+" : String(safeCount);
  if (link) link.setAttribute("aria-label", safeCount ? `Notifications, ${safeCount} unread` : "Notifications");
}

async function refreshUnreadCount() {
  if (!client || !userId) return;
  const request = ++countRequest;
  const { count, error } = await client
    .from("user_notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);
  if (request !== countRequest) return;
  showCount(error ? 0 : (count || 0));
}

async function init() {
  if (!link || !badge || !cfg.url || !cfg.publishableKey) return;
  try {
    client = createClient(cfg.url, cfg.publishableKey);
    const { data, error } = await client.auth.getUser();
    if (error || !data?.user) {
      showCount(0);
      return;
    }
    userId = data.user.id;
    await refreshUnreadCount();

    channel = client
      .channel("topbar-notifications-" + userId)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "user_notifications",
        filter: "user_id=eq." + userId
      }, () => refreshUnreadCount())
      .subscribe();

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") refreshUnreadCount();
    });
    client.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        userId = null;
        showCount(0);
      }
    });
  } catch {
    showCount(0);
  }
}

init();
