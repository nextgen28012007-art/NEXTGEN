import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const supabase = cfg.url && cfg.publishableKey ? createClient(cfg.url, cfg.publishableKey) : null;
const $ = (id) => document.getElementById(id);
const IMAGE_DURATION = 7000;
let stories = [], index = -1, user = null, timer = null, activeMedia = null, closed = false;

function show(message, bad = false) {
  $("storyViewerStatus").textContent = message;
  $("storyViewerStatus").dataset.state = bad ? "error" : "ok";
}
function stopPlayback() {
  if (timer) window.clearInterval(timer);
  timer = null;
  if (activeMedia instanceof HTMLVideoElement) {
    activeMedia.pause();
    activeMedia.removeAttribute("src");
    activeMedia.load();
  }
  activeMedia = null;
}
function closeViewer() {
  if (closed) return;
  closed = true;
  stopPlayback();
  location.href = "../index.html";
}
function move(direction) {
  if (closed) return;
  const next = index + direction;
  if (next < 0) return;
  if (next >= stories.length) { closeViewer(); return; }
  index = next;
  renderStory();
}
function setProgress(value) {
  const fill = $("storyProgress").children[index]?.firstElementChild;
  if (fill) fill.style.width = Math.max(0, Math.min(100, value)) + "%";
}
function startImageTimer() {
  const started = Date.now();
  timer = window.setInterval(() => {
    const progress = (Date.now() - started) / IMAGE_DURATION;
    setProgress(progress * 100);
    if (progress >= 1) move(1);
  }, 80);
}
function startVideoProgress(video) {
  const update = () => {
    if (!video.duration || !Number.isFinite(video.duration)) return;
    setProgress(video.currentTime / video.duration * 100);
  };
  video.addEventListener("timeupdate", update);
  video.addEventListener("ended", () => move(1), { once: true });
  video.addEventListener("error", () => show("This video could not be played. Tap the right side to continue.", true), { once: true });
  video.play().catch(() => show("Tap the video to start playback, or use the left/right side to change stories.", true));
}
async function renderStory() {
  stopPlayback();
  const story = stories[index];
  if (!story) { closeViewer(); return; }
  $("storyViewerAuthor").textContent = story.author_label || "NEXTGEN Member";
  $("storyViewerExpiry").textContent = new Date(story.created_at).toLocaleString();
  $("storyViewerCaption").textContent = story.caption || "";
  $("storyDelete").hidden = !user || user.id !== story.user_id;
  $("storyProgress").replaceChildren();
  stories.forEach((_, i) => {
    const track = document.createElement("span");
    track.className = "ng-story-progress-track";
    const fill = document.createElement("span");
    fill.className = "ng-story-progress-fill";
    if (i < index) fill.style.width = "100%";
    track.append(fill);
    $("storyProgress").append(track);
  });
  const stage = $("storyMedia");
  stage.replaceChildren();
  if (story.media_type === "video") {
    const video = document.createElement("video");
    video.className = "ng-story-video";
    video.src = story.signedUrl;
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.setAttribute("aria-label", "Story video shared by " + (story.author_label || "NEXTGEN Member"));
    stage.append(video);
    activeMedia = video;
    startVideoProgress(video);
  } else {
    const img = document.createElement("img");
    img.src = story.signedUrl;
    img.alt = "Story photo shared by " + (story.author_label || "NEXTGEN Member");
    stage.append(img);
    activeMedia = img;
    startImageTimer();
  }
  if (user && user.id !== story.user_id) {
    await supabase.from("home_feed_story_views").upsert(
      { story_id: story.id, viewer_id: user.id },
      { onConflict: "story_id,viewer_id", ignoreDuplicates: true }
    );
  }
  const url = new URL(location.href);
  url.searchParams.set("story", story.id);
  history.replaceState(null, "", url);
}
async function init() {
  if (!supabase) { show("NEXTGEN Supabase configuration is missing.", true); return; }
  const targetId = new URLSearchParams(location.search).get("story");
  if (!targetId) { show("No story was selected.", true); return; }
  const { data: auth } = await supabase.auth.getUser();
  user = auth?.user || null;
  const columns = "id,user_id,author_label,caption,image_path,media_type,audience,created_at,expires_at";
  const { data: active, error } = await supabase.from("home_feed_stories")
    .select(columns).gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false }).limit(60);
  if (error) { show("Stories could not be loaded. Check the approved Stories migration.", true); return; }
  stories = active || [];
  if (!stories.some((item) => item.id === targetId)) {
    const { data: target } = await supabase.from("home_feed_stories").select(columns).eq("id", targetId).maybeSingle();
    if (target) stories.push(target);
  }
  const signed = await Promise.all(stories.map(async (story) => {
    const result = await supabase.storage.from("home-stories").createSignedUrl(story.image_path, 900);
    return result.error || !result.data?.signedUrl ? null : { ...story, signedUrl: result.data.signedUrl };
  }));
  stories = signed.filter(Boolean);
  index = stories.findIndex((item) => item.id === targetId);
  if (index < 0) { show("This story is unavailable, expired, or private.", true); return; }
  $("storyViewerCard").hidden = false;
  show("");
  $("storyClose").addEventListener("click", closeViewer);
  $("storyMedia").addEventListener("click", (event) => {
    const bounds = $("storyMedia").getBoundingClientRect();
    const position = (event.clientX - bounds.left) / bounds.width;
    if (position < 0.36) move(-1);
    else if (position > 0.64) move(1);
    else if (activeMedia instanceof HTMLVideoElement) {
      activeMedia.muted = !activeMedia.muted;
      show(activeMedia.muted ? "Video sound off." : "Video sound on.");
    }
  });
  $("storyDelete").addEventListener("click", async () => {
    const story = stories[index];
    if (!user || user.id !== story.user_id || !confirm("Delete this story?")) return;
    stopPlayback();
    const removed = await supabase.from("home_feed_stories").delete().eq("id", story.id).eq("user_id", user.id);
    if (removed.error) { show("Story could not be deleted.", true); renderStory(); return; }
    await supabase.storage.from("home-stories").remove([story.image_path]);
    stories.splice(index, 1);
    if (!stories.length) { closeViewer(); return; }
    index = Math.min(index, stories.length - 1);
    renderStory();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeViewer();
    if (event.key === "ArrowRight") move(1);
    if (event.key === "ArrowLeft") move(-1);
  });
  window.addEventListener("pagehide", stopPlayback, { once: true });
  await renderStory();
}
init().catch(() => show("Story could not be opened.", true));
