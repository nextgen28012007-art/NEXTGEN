import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const button = document.getElementById("mobile-sign-out");
const status = document.getElementById("signout-status");
const config = window.NEXTGEN_SUPABASE_CONFIG || {};

button?.addEventListener("click", async () => {
  if (button.disabled) return;
  if (!config.url || !config.publishableKey) {
    if (status) status.textContent = "Account service is unavailable. Refresh and try again.";
    return;
  }
  button.disabled = true;
  button.textContent = "Signing out…";
  if (status) status.textContent = "Ending your session securely…";
  try {
    const client = createClient(config.url, config.publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
    });
    const { error } = await client.auth.signOut();
    if (error) throw error;
    location.replace("/account/auth.html");
  } catch {
    button.disabled = false;
    button.textContent = "Logout";
    if (status) status.textContent = "Could not sign out. Please try again.";
  }
});
