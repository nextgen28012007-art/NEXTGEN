import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const OFFICIAL_HANDLE = "NEXTGENOfficial-cls";
const ALLOWED_ORIGINS = new Set(["https://nextgen-9b6.pages.dev"]);
const headers = (origin: string | null) => {
  const h = new Headers({
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  });
  if (origin && ALLOWED_ORIGINS.has(origin)) h.set("Access-Control-Allow-Origin", origin);
  return h;
};
const reply = (status: number, body: Record<string, unknown>, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: headers(origin) });

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (origin && !ALLOWED_ORIGINS.has(origin)) return reply(403, { error: "Origin not allowed." }, origin);
  if (req.method === "OPTIONS") return new Response("ok", { headers: headers(origin) });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed." }, origin);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const youtubeKey = Deno.env.get("YOUTUBE_DATA_API_KEY");
  const authHeader = req.headers.get("Authorization");
  if (!supabaseUrl || !anonKey || !serviceKey || !youtubeKey) {
    return reply(503, { error: "Education video sync is not configured." }, origin);
  }
  if (!authHeader?.startsWith("Bearer ")) return reply(401, { error: "Sign-in required." }, origin);

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: auth } = await userClient.auth.getUser();
  if (!auth.user) return reply(401, { error: "Your session is invalid." }, origin);
  const { data: isOwner, error: ownerError } = await userClient.rpc("edu_is_active_owner");
  if (ownerError || isOwner !== true) return reply(403, { error: "Only an active NEXTGEN Owner can sync official classes." }, origin);

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const api = async (url: URL) => {
    url.searchParams.set("key", youtubeKey);
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    const data = await response.json();
    if (!response.ok) throw new Error("YouTube Data API request failed.");
    return data;
  };

  try {
    const channelUrl = new URL("https://www.googleapis.com/youtube/v3/channels");
    channelUrl.searchParams.set("part", "id,contentDetails");
    channelUrl.searchParams.set("forHandle", OFFICIAL_HANDLE);
    const channelData = await api(channelUrl);
    const channel = channelData.items?.[0];
    if (!channel?.id || !channel.contentDetails?.relatedPlaylists?.uploads) {
      return reply(502, { error: "The configured official YouTube channel could not be verified." }, origin);
    }
    const channelId = String(channel.id);
    const uploadsId = String(channel.contentDetails.relatedPlaylists.uploads);

    const playlistItems: any[] = [];
    let pageToken: string | undefined;
    for (let page = 0; page < 20; page++) {
      const listUrl = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
      listUrl.searchParams.set("part", "contentDetails");
      listUrl.searchParams.set("playlistId", uploadsId);
      listUrl.searchParams.set("maxResults", "50");
      if (pageToken) listUrl.searchParams.set("pageToken", pageToken);
      const data = await api(listUrl);
      playlistItems.push(...(data.items ?? []));
      pageToken = data.nextPageToken;
      if (!pageToken) break;
    }
    if (pageToken) return reply(503, { error: "The official channel contains more videos than this safe sync batch supports. No changes were applied." }, origin);

    const ids = [...new Set(playlistItems.map(x => x.contentDetails?.videoId).filter((x): x is string => typeof x === "string"))];
    const verifiedRows: Record<string, unknown>[] = [];
    for (let i = 0; i < ids.length; i += 50) {
      const videoUrl = new URL("https://www.googleapis.com/youtube/v3/videos");
      videoUrl.searchParams.set("part", "snippet,status");
      videoUrl.searchParams.set("id", ids.slice(i, i + 50).join(","));
      const data = await api(videoUrl);
      for (const video of data.items ?? []) {
        if (video.snippet?.channelId !== channelId) continue;
        if (video.status?.privacyStatus !== "public" || video.status?.embeddable === false) continue;
        verifiedRows.push({
          video_id: video.id,
          channel_id: channelId,
          title: String(video.snippet.title ?? "NEXTGEN class").slice(0, 300),
          description: String(video.snippet.description ?? "").slice(0, 5000),
          published_at: video.snippet.publishedAt ?? null,
          privacy_status: "public",
          is_verified: true,
          verified_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }
    }

    // Only mutate after the complete channel and video verification pass succeeded.
    const { error: hideError } = await admin.from("edu_youtube_videos").update({ is_verified: false }).eq("is_verified", true);
    if (hideError) throw hideError;
    if (verifiedRows.length) {
      const { error: saveError } = await admin.from("edu_youtube_videos").upsert(verifiedRows, { onConflict: "video_id" });
      if (saveError) throw saveError;
    }
    return reply(200, {
      success: true,
      official_channel: "https://www.youtube.com/@" + OFFICIAL_HANDLE,
      verified_video_count: verifiedRows.length,
      note: "Only public, embeddable uploads verified against the official channel were published to NEXTGEN Education.",
    }, origin);
  } catch (error) {
    console.error("Official Education YouTube sync failed:", error);
    return reply(502, { error: "Official YouTube sync did not complete. Retry after checking the configured YouTube API and database permissions." }, origin);
  }
});
