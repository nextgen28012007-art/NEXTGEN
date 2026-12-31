import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ALLOWED_ORIGINS = new Set(["https://nextgen-9b6.pages.dev"]);

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  const headers = new Headers({
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  });
  if (origin && ALLOWED_ORIGINS.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
  if (origin && !ALLOWED_ORIGINS.has(origin)) return new Response(JSON.stringify({ error: "Origin not allowed." }), { status: 403, headers });
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed." }), { status: 405, headers });

  const authorization = req.headers.get("Authorization");
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!authorization?.startsWith("Bearer ") || !url || !anonKey || !serviceKey) {
    return new Response(JSON.stringify({ error: "Sign-in required or token service unavailable." }), { status: 401, headers });
  }
  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: auth, error: authError } = await userClient.auth.getUser();
  if (authError || !auth.user) return new Response(JSON.stringify({ error: "Your session is invalid." }), { status: 401, headers });

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.rpc("ai_tokens_get_balance", { p_user_id: auth.user.id });
  if (error || !Array.isArray(data) || !data[0]) {
    return new Response(JSON.stringify({ error: "AI token balance is temporarily unavailable." }), { status: 503, headers });
  }
  return new Response(JSON.stringify({
    balance: data[0].balance,
    max_balance: data[0].max_balance,
    refill_per_hour: data[0].refill_per_hour,
    next_refill_at: data[0].next_refill_at,
    token_unit: "provider_tokens",
  }), { status: 200, headers });
});
