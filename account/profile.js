import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm";

const $ = (selector) => document.querySelector(selector);
const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const status = $("#profile-status");

function setStatus(message, kind = "muted") {
  if (!status) return;
  status.textContent = message;
  status.className = kind;
}

async function init() {
  if (!cfg.url || !cfg.publishableKey) {
    throw new Error("Account service configuration is unavailable. Refresh and try again.");
  }
  const sb = createClient(cfg.url, cfg.publishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
  });
  const { data: { user }, error: authError } = await sb.auth.getUser();
  if (authError) throw authError;
  if (!user) {
    location.replace(new URL("auth.html", location.href).href);
    return;
  }

  $("#email").value = user.email || "";
  const { data, error } = await sb
    .from("user_profiles")
    .select("display_name,username,phone_number,bio")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw error;
  const profile = data || {};
  $("#display-name").value = profile.display_name || user.user_metadata?.display_name || "";
  $("#username").value = profile.username || "";
  $("#phone").value = profile.phone_number || "";
  $("#bio").value = profile.bio || "";
  $("#avatar").textContent = (profile.display_name || user.email || "U").trim().charAt(0).toUpperCase();
  setStatus("Your profile is ready.", "muted");

  $("#profile-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    const originalLabel = submit.textContent;
    submit.textContent = "Saving…";
    setStatus("Saving your profile…", "muted");

    try {
      const payload = {
        display_name: $("#display-name").value.trim(),
        username: $("#username").value.trim() || null,
        phone_number: $("#phone").value.trim() || null,
        bio: $("#bio").value.trim() || null,
        updated_at: new Date().toISOString()
      };
      const { error: saveError } = await sb
        .from("user_profiles")
        .upsert({ id: user.id, ...payload }, { onConflict: "id" });
      if (saveError) throw saveError;

      const { error: activityError } = await sb.from("account_activity").insert({
        user_id: user.id,
        action_code: "profile.updated",
        details: { fields: ["display_name", "username", "phone_number", "bio"] }
      });
      if (activityError) console.warn("Profile saved; activity log unavailable:", activityError.message);

      $("#avatar").textContent = payload.display_name.charAt(0).toUpperCase() || "U";
      setStatus("Profile saved successfully.", "success");
    } catch (error) {
      console.error("NEXTGEN profile save failed:", error);
      setStatus("Profile could not be saved: " + (error?.message || "Please try again."), "error");
    } finally {
      submit.disabled = false;
      submit.textContent = originalLabel;
    }
  });
}

init().catch((error) => {
  console.error("NEXTGEN profile initialization failed:", error);
  setStatus("Profile could not be loaded: " + (error?.message || "Please refresh and sign in again."), "error");
});
