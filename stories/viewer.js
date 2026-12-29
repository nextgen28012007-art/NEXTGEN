import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const supabase = cfg.url && cfg.publishableKey ? createClient(cfg.url, cfg.publishableKey) : null;
const $ = (id) => document.getElementById(id);
const STORY_DURATION = 8000;
let stories = [], index = -1, user = null, elapsed = 0, lastTick = 0, timer = null, paused = false;
function show(message, bad = false) { $("storyViewerStatus").textContent = message; $("storyViewerStatus").dataset.state = bad ? "error" : "ok"; }
function stopTimer() { if (timer) window.clearInterval(timer); timer = null; }
function startTimer() {
  stopTimer(); lastTick = Date.now(); paused = false; $("storyPause").textContent = "Pause";
  timer = window.setInterval(() => {
    const now = Date.now();
    if (paused) { lastTick = now; return; }
    elapsed += now - lastTick; lastTick = now;
    const bar = $("storyProgress").firstElementChild;
    if (bar) bar.style.width = Math.min(100, elapsed / STORY_DURATION * 100) + "%";
    if (elapsed >= STORY_DURATION) move(1);
  }, 100);
}
async function renderStory() {
  const story = stories[index];
  if (!story) { location.href = "../index.html"; return; }
  $("storyViewerAuthor").textContent = story.author_label || "NEXTGEN Member";
  $("storyViewerExpiry").textContent = new Date(story.created_at).toLocaleString();
  $("storyViewerCaption").textContent = story.caption || "";
  $("storyViewerImage").src = story.signedUrl;
  $("storyViewerImage").alt = "Story shared by " + (story.author_label || "NEXTGEN Member");
  $("storyPrevious").disabled = index <= 0;
  $("storyNext").disabled = index >= stories.length - 1;
  $("storyDelete").hidden = !user || user.id !== story.user_id;
  $("storyProgress").replaceChildren();
  stories.forEach((_, i) => {
    const track = document.createElement("span");
    track.className = "ng-story-progress-track";
    const fill = document.createElement("span");
    fill.className = "ng-story-progress-fill";
    if (i < index) fill.style.width = "100%";
    track.append(fill); $("storyProgress").append(track);
  });
  const fill = $("storyProgress").children[index]?.firstElementChild;
  if (fill) fill.style.width = "0%";
  if (user && user.id !== story.user_id) {
    await supabase.from("home_feed_story_views").upsert({
      story_id: story.id, viewer_id: user.id
    }, { onConflict: "story_id,viewer_id", ignoreDuplicates: true });
  }
  const url = new URL(location.href); url.searchParams.set("story", story.id);
  history.replaceState(null, "", url);
  elapsed = 0; startTimer();
}
function move(direction) {
  const next = index + direction;
  if (next < 0 || next >= stories.length) { stopTimer(); location.href = "../index.html"; return; }
  index = next; renderStory();
}
async function init() {
  if (!supabase) { show("NEXTGEN Supabase configuration is missing.", true); return; }
  const targetId = new URLSearchParams(location.search).get("story");
  if (!targetId) { show("No story was selected.", true); return; }
  const { data: auth } = await supabase.auth.getUser(); user = auth?.user || null;
  const { data: active, error } = await supabase.from("home_feed_stories")
    .select("id,user_id,author_label,caption,image_path,audience,created_at,expires_at")
    .gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(60);
  if (error) { show("Stories could not be loaded.", true); return; }
  stories = active || [];
  if (!stories.some((item) => item.id === targetId)) {
    const { data: target } = await supabase.from("home_feed_stories")
      .select("id,user_id,author_label,caption,image_path,audience,created_at,expires_at")
      .eq("id", targetId).maybeSingle();
    if (target) stories.push(target);
  }
  const signed = await Promise.all(stories.map(async (story) => {
    const result = await supabase.storage.from("home-stories").createSignedUrl(story.image_path, 900);
    return result.error || !result.data?.signedUrl ? null : { ...story, signedUrl: result.data.signedUrl };
  }));
  stories = signed.filter(Boolean);
  index = stories.findIndex((item) => item.id === targetId);
  if (index < 0) { show("This story is unavailable, expired, or private.", true); return; }
  $("storyViewerCard").hidden = false; show("");
  $("storyClose").addEventListener("click", () => { stopTimer(); location.href = "../index.html"; });
  $("storyPrevious").addEventListener("click", () => move(-1));
  $("storyNext").addEventListener("click", () => move(1));
  $("storyPause").addEventListener("click", () => {
    if (paused) { paused = false; lastTick = Date.now(); $("storyPause").textContent = "Pause"; }
    else { paused = true; $("storyPause").textContent = "Resume"; }
  });
  $("storyDelete").addEventListener("click", async () => {
    const story = stories[index];
    if (!user || user.id !== story.user_id || !confirm("Delete this story?")) return;
    stopTimer();
    const removed = await supabase.from("home_feed_stories").delete().eq("id", story.id).eq("user_id", user.id);
    if (removed.error) { show("Story could not be deleted.", true); startTimer(); return; }
    await supabase.storage.from("home-stories").remove([story.image_path]);
    stories.splice(index, 1);
    if (!stories.length) { location.href = "../index.html"; return; }
    index = Math.min(index, stories.length - 1); renderStory();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") { stopTimer(); location.href = "../index.html"; }
    if (event.key === "ArrowRight") move(1);
    if (event.key === "ArrowLeft") move(-1);
    if (event.code === "Space") { event.preventDefault(); $("storyPause").click(); }
  });
  const tick = window.setInterval(() => { if (paused) lastTick = Date.now(); }, 100);
  window.addEventListener("pagehide", () => { stopTimer(); window.clearInterval(tick); });
  await renderStory();
}
init().catch(() => show("Story could not be opened.", true));
