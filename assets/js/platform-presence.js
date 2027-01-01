/* NEXTGEN live presence heartbeat.
 * Platform is "android" only when the native wrapper explicitly identifies itself
 * (window.NEXTGEN_NATIVE_APP = true) or the standard Android WebView UA marker is present.
 * Ordinary Android/iOS browsers remain website sessions.
 */
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

(() => {
  "use strict";
  const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
  if (!cfg.url || !cfg.publishableKey) return;

  const ua = navigator.userAgent || "";
  const androidStandalone = /(Android)/i.test(ua) &&
    (window.matchMedia?.("(display-mode: standalone)")?.matches === true || navigator.standalone === true);
  const nativeAndroid = window.NEXTGEN_NATIVE_APP === true ||
    (/(Android)/i.test(ua) && /;\s*wv\)/i.test(ua)) || androidStandalone;
  const platform = nativeAndroid ? "android" : "web";
  const key = "nextgen_presence_session_v1";
  let client;
  let timer = 0;
  let running = false;

  function sessionId() {
    try {
      let value = sessionStorage.getItem(key);
      if (!value || !/^[0-9a-f-]{36}$/i.test(value)) {
        value = crypto.randomUUID();
        sessionStorage.setItem(key, value);
      }
      return value;
    } catch {
      return crypto.randomUUID();
    }
  }

  async function ping() {
    if (document.visibilityState !== "visible" || !running) return;
    try {
      const { data: { session } } = await client.auth.getSession();
      if (!session) {
        running = false;
        if (timer) window.clearInterval(timer);
        return;
      }
      const { error } = await client.functions.invoke("nextgen-presence", {
        body: { action: "heartbeat", session_id: sessionId(), platform }
      });
      if (error) console.warn("NEXTGEN presence heartbeat unavailable:", error.message);
    } catch (error) {
      console.warn("NEXTGEN presence heartbeat unavailable:", error?.message || error);
    }
  }

  async function start() {
    client = createClient(cfg.url, cfg.publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    const { data: { session } } = await client.auth.getSession();
    if (!session) return;
    running = true;
    await ping();
    timer = window.setInterval(ping, 30000);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && running) ping();
  });
  window.addEventListener("pageshow", () => {
    if (running && document.visibilityState === "visible") ping();
  });
  client = null;
  start().catch(error => console.warn("NEXTGEN presence could not start:", error?.message || error));
})();
