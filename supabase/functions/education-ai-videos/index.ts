import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const OFFICIAL_CHANNEL = "https://www.youtube.com/@NEXTGENOfficial-cls";
const ALLOWED_ORIGINS = new Set(["https://nextgen-9b6.pages.dev"]);
function response(status: number, body: Record<string, unknown>, origin: string | null) {
  const h = new Headers({
    "Content-Type": "application/json", "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff", "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  });
  if (origin && ALLOWED_ORIGINS.has(origin)) h.set("Access-Control-Allow-Origin", origin);
  return new Response(JSON.stringify(body), { status, headers: h });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (origin && !ALLOWED_ORIGINS.has(origin)) return response(403, { error: "Origin not allowed." }, origin);
  if (req.method === "OPTIONS") return new Response("ok", { headers: { "Access-Control-Allow-Origin": origin ?? "", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" } });
  if (req.method !== "POST") return response(405, { error: "Method not allowed." }, origin);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authHeader = req.headers.get("Authorization");
  if (!supabaseUrl || !anonKey || !serviceKey) return response(503, { error: "Education video suggestions are not configured." }, origin);
  if (!authHeader?.startsWith("Bearer ")) return response(401, { error: "Sign-in required." }, origin);

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: auth } = await userClient.auth.getUser();
  if (!auth.user) return response(401, { error: "Your session is invalid." }, origin);

  let body: { query?: unknown };
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).byteLength > 2048) return response(413, { error: "Request is too large." }, origin);
    body = JSON.parse(raw);
  } catch { return response(400, { error: "Invalid JSON." }, origin); }
  const query = typeof body.query === "string" ? body.query.trim() : "";
  if (query.length < 2 || query.length > 160) return response(400, { error: "Enter a topic between 2 and 160 characters." }, origin);

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.from("edu_youtube_videos")
    .select("video_id,title,description,subject,chapter,published_at")
    .eq("is_verified", true).eq("privacy_status", "public")
    .order("published_at", { ascending: false }).limit(100);
  if (error) return response(503, { error: "Official Education video catalog is unavailable." }, origin);
  const terms = query.toLocaleLowerCase().split(/\\s+/).filter(Boolean);
  const matches = (data ?? []).map((item: any) => {
    const haystack = [item.title, item.description, item.subject, item.chapter].join(" ").toLocaleLowerCase();
    return { item, score: terms.reduce((score, term) => score + (haystack.includes(term) ? 1 : 0), 0) };
  }).filter((entry: any) => entry.score > 0)
    .sort((a: any, b: any) => b.score - a.score)
    .slice(0, 12).map((entry: any) => entry.item);
  const videos = (data ?? []).map((item: any) => ({
    title: item.title,
    subject: item.subject,
    chapter: item.chapter,
    url: "https://www.youtube.com/watch?v=" + item.video_id,
    embed_url: "https://www.youtube-nocookie.com/embed/" + item.video_id,
    channel: OFFICIAL_CHANNEL,
  }));
  return response(200, {
    source: OFFICIAL_CHANNEL,
    videos,
    message: videos.length ? "These results come only from the verified NEXTGEN Official Classes channel." : "No matching published video is currently available on the official channel.",
  }, origin);
});
