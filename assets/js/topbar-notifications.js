import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const link = document.getElementById("notificationLink");
const badge = document.getElementById("notificationUnreadCount");

function showCount(count) {
  if (!badge) return;
  const safeCount = Number.isFinite(count) ? Math.max(0, count) : 0;
  badge.hidden = safeCount === 0;
  badge.textContent = safeCount > 99 ? "99+" : String(safeCount);
  if (link) link.setAttribute("aria-label", safeCount ? `Notifications, ${safeCount} unread` : "Notifications");
}

async function init() {
  if (!link || !badge || !cfg.url || !cfg.publishableKey) return;
  try {
    const client = createClient(cfg.url, cfg.publishableKey);
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError || !user) return;
    const { count, error } = await client
      .from("user_notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .is("read_at", null);
    if (error) {
      showCount(0);
      return;
    }
    showCount(count || 0);
  } catch {
    showCount(0);
  }
}

init();
