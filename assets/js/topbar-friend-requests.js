import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const config = window.NEXTGEN_SUPABASE_CONFIG || {};
const links = [...document.querySelectorAll("[data-friend-requests-link]")];
if (config.url && config.publishableKey && links.length) {
  const supabase = createClient(config.url, config.publishableKey);
  const badges = links.map((link) => link.querySelector("[data-friend-request-count]")).filter(Boolean);
  let activeUserId = null;
  let channel = null;
  let refreshTimer = null;

  function renderCount(value) {
    const count = Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
    badges.forEach((badge) => {
      badge.textContent = count > 99 ? "99+" : String(count);
      badge.hidden = count === 0;
    });
    links.forEach((link) => {
      link.setAttribute("aria-label", count
        ? `Friend Requests, ${count} pending`
        : "Friend Requests");
    });
  }

  async function refreshCount() {
    const requestedUserId = activeUserId;
    if (!requestedUserId) {
      renderCount(0);
      return;
    }
    const { data, error } = await supabase.rpc("get_social_counts");
    if (requestedUserId !== activeUserId) return;
    if (error) {
      renderCount(0);
      console.error("Friend request navigation count failed", error);
      return;
    }
    renderCount(Number(data?.[0]?.incoming_requests) || 0);
  }

  function scheduleRefresh() {
    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(refreshCount, 180);
  }

  async function syncSession(session) {
    const nextUserId = session?.user?.id || null;
    if (nextUserId === activeUserId) {
      await refreshCount();
      return;
    }
    if (channel) {
      await supabase.removeChannel(channel);
      channel = null;
    }
    activeUserId = nextUserId;
    if (!activeUserId) {
      renderCount(0);
      return;
    }
    await refreshCount();
    if (activeUserId !== nextUserId) return;
    channel = supabase.channel("friend-request-nav-" + nextUserId)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "social_friend_requests",
        filter: "recipient_id=eq." + nextUserId
      }, scheduleRefresh)
      .subscribe();
  }

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (!sessionError) await syncSession(sessionData?.session || null);
  supabase.auth.onAuthStateChange((_event, session) => {
    window.setTimeout(() => syncSession(session), 0);
  });
}
