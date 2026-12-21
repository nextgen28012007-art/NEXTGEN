/* NEXTGEN User Dashboard — use the same pinned Supabase SDK as account/auth.html. */
(() => {
  "use strict";
  const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
  const sdk = window.supabase;
  const $ = (selector) => document.querySelector(selector);
  const status = $("#dashboard-status");

  function showError(message) {
    if (status) {
      status.textContent = message;
      status.classList.add("error");
    }
  }

  async function init() {
    if (typeof sdk?.createClient !== "function") {
      throw new Error("The Supabase SDK did not load. Refresh the page and try again.");
    }
    if (!cfg.url || !cfg.publishableKey) {
      throw new Error("NEXTGEN account configuration is missing.");
    }

    const sb = sdk.createClient(cfg.url, cfg.publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
    });

    const { data: sessionData, error: sessionError } = await sb.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData?.session?.user) {
      location.replace(new URL("auth.html", location.href).href);
      return;
    }

    const user = sessionData.session.user;
    const { data: profile, error: profileError } = await sb
      .from("user_profiles").select("display_name").eq("id", user.id).maybeSingle();

    // A missing profile row must not sign the user out or send them back to login.
    if (profileError) console.warn("NEXTGEN profile lookup:", profileError.message);
    const name = profile?.display_name || user.user_metadata?.display_name || "Member";
    $("#welcome-name").textContent = name;
    $("#welcome-email").textContent = user.email || "";
    $("#avatar").textContent = name.trim().charAt(0).toUpperCase() || "U";

    const planName = $("#dashboard-plan-name");
    const planStatus = $("#dashboard-plan-status");
    try {
      const { data: subscription, error: subscriptionError } = await sb
        .from("user_subscriptions")
        .select("ends_at,payment_plans(display_name)")
        .eq("user_id", user.id)
        .eq("status", "active")
        .gt("ends_at", new Date().toISOString())
        .order("ends_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (subscriptionError) throw subscriptionError;
      planName.textContent = subscription?.payment_plans?.display_name || "NEXTGEN Free";
      planStatus.textContent = subscription
        ? "Active · Valid until " + new Date(subscription.ends_at).toLocaleDateString()
        : "Starter access · No active paid subscription";
    } catch (error) {
      planName.textContent = "Unavailable";
      planStatus.textContent = "Subscription status could not be loaded. Open Subscription & Billing to retry.";
      console.warn("NEXTGEN subscription lookup:", error.message);
    }

    const { data: rows, error: activityError } = await sb
      .from("account_activity").select("action_code,created_at")
      .eq("user_id", user.id).order("created_at", { ascending: false }).limit(8);

    const host = $("#recent-activity");
    if (activityError) {
      host.textContent = "Activity could not be loaded.";
      console.warn("NEXTGEN activity lookup:", activityError.message);
      return;
    }
    host.replaceChildren();
    if (!rows?.length) {
      const empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "No recent account activity.";
      host.append(empty);
      return;
    }
    for (const row of rows) {
      const item = document.createElement("div");
      item.className = "list";
      const time = new Date(row.created_at).toLocaleString();
      item.textContent = String(row.action_code || "Account activity").replaceAll(".", " · ") + " — " + time;
      host.append(item);
    }
  }

  init().catch((error) => {
    console.error("NEXTGEN dashboard initialization failed:", error);
    showError("Your account session could not be loaded: " + (error?.message || "Unknown error") + ". Please refresh. If the problem continues, sign out and sign in again.");
  });
})();
