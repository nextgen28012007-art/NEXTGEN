/* NEXTGEN User Panel sign-out — shares the same Supabase SDK/config as auth. */
(() => {
  "use strict";
  const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
  const sdk = window.supabase;
  const btn = document.querySelector("#top-sign-out");
  if (!btn) return;
  if (typeof sdk?.createClient !== "function" || !cfg.url || !cfg.publishableKey) {
    btn.addEventListener("click", () => alert("Account service is unavailable. Refresh and try again."));
    return;
  }
  const sb = sdk.createClient(cfg.url, cfg.publishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
  });
  btn.addEventListener("click", async () => {
    btn.disabled = true;
    btn.textContent = "Signing out…";
    const { error } = await sb.auth.signOut();
    if (error) {
      btn.disabled = false;
      btn.textContent = "Sign out";
      alert("Could not sign out. Please try again.");
      return;
    }
    location.replace(new URL("auth.html", location.href).href);
  });
})();
