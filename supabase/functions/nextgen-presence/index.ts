import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ALLOWED_ORIGIN_PATTERN = /^https:\/\/([a-z0-9-]+\.)?nextgen-9b6\.pages\.dev$/i;
function isAllowedOrigin(origin: string | null) { return !!origin && ALLOWED_ORIGIN_PATTERN.test(origin); }
const ACTIVE_WINDOW_SECONDS = 90;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function headers(origin: string | null) {
  const h = new Headers({
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Vary": "Origin"
  });
  if (origin && isAllowedOrigin(origin)) h.set("Access-Control-Allow-Origin", origin);
  return h;
}
function reply(status: number, body: Record<string, unknown>, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: headers(origin) });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (origin && !isAllowedOrigin(origin)) return reply(403, { error: "Origin not allowed." }, null);
  if (req.method === "OPTIONS") return new Response("ok", { headers: headers(origin) });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed." }, origin);

  const authHeader = req.headers.get("Authorization");
  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !service) return reply(503, { error: "Presence service is not configured." }, origin);
  if (!authHeader?.startsWith("Bearer ")) return reply(401, { error: "Sign-in required." }, origin);

  const userClient = createClient(url, anon, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: auth, error: authError } = await userClient.auth.getUser();
  if (authError || !auth.user) return reply(401, { error: "Your session is invalid." }, origin);

  let body: { action?: string; session_id?: string; platform?: string };
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).byteLength > 1200) return reply(413, { error: "Request is too large." }, origin);
    body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Invalid body");
  } catch {
    return reply(400, { error: "A valid JSON request is required." }, origin);
  }

  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  if (body.action === "heartbeat") {
    if (!body.session_id || !UUID_RE.test(body.session_id)) return reply(400, { error: "Invalid presence session." }, origin);
    if (body.platform !== "web" && body.platform !== "android") return reply(400, { error: "Invalid platform." }, origin);
    const now = new Date().toISOString();
    const { error } = await admin.from("platform_presence").upsert({
      session_id: body.session_id,
      user_id: auth.user.id,
      platform: body.platform,
      last_seen_at: now
    }, { onConflict: "session_id" });
    if (error) {
      console.error("Presence heartbeat failed:", error.message);
      return reply(503, { error: "Presence could not be updated." }, origin);
    }
    // Opportunistic cleanup; records older than one day are never needed.
    await admin.from("platform_presence").delete().lt("last_seen_at", new Date(Date.now() - 86400000).toISOString());
    return reply(200, { ok: true, active_window_seconds: ACTIVE_WINDOW_SECONDS }, origin);
  }

  if (body.action === "snapshot") {
    // Re-check Owner + verified MFA for every read; browser navigation is not an access control.
    const { error: ownerError } = await userClient.rpc("owner_presence_authorized");
    if (ownerError) return reply(403, { error: "Chairman access and authenticator verification are required." }, origin);
    const cutoff = new Date(Date.now() - ACTIVE_WINDOW_SECONDS * 1000).toISOString();
    const { data, error } = await admin.from("platform_presence")
      .select("user_id,platform,last_seen_at")
      .gte("last_seen_at", cutoff);
    if (error) {
      console.error("Presence snapshot failed:", error.message);
      return reply(503, { error: "Live presence data is temporarily unavailable." }, origin);
    }
    const web = new Set<string>();
    const android = new Set<string>();
    const all = new Set<string>();
    for (const row of data || []) {
      all.add(row.user_id);
      if (row.platform === "web") web.add(row.user_id);
      if (row.platform === "android") android.add(row.user_id);
    }
    return reply(200, {
      active_window_seconds: ACTIVE_WINDOW_SECONDS,
      website_active_users: web.size,
      android_app_active_users: android.size,
      total_active_users: all.size,
      sampled_at: new Date().toISOString()
    }, origin);
  }

  return reply(400, { error: "Unknown presence action." }, origin);
});
