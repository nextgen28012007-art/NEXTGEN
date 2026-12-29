import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const supabase = cfg.url && cfg.publishableKey ? createClient(cfg.url, cfg.publishableKey) : null;
const root = document.getElementById("homeStoriesRail");
const el = (tag, cls, text) => { const node = document.createElement(tag); if (cls) node.className = cls; if (text !== undefined) node.textContent = text; return node; };
async function loadStories() {
  if (!root || !supabase) return;
  const { data: stories, error } = await supabase.from("home_feed_stories")
    .select("id,user_id,author_label,caption,image_path,media_type,audience,created_at,expires_at")
    .gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(60);
  if (error) {
    root.replaceChildren(el("p", "ng-story-hint", "Stories are temporarily unavailable. Check the approved Stories migration."));
    return;
  }
  const groups = new Map();
  for (const story of stories || []) if (!groups.has(story.user_id)) groups.set(story.user_id, story);
  root.replaceChildren();
  const add = el("a", "ng-story-tile ng-story-add", "+");
  add.href = "stories/editor.html";
  add.setAttribute("aria-label", "Create a story");
  add.append(el("span", "", "Add story"));
  root.append(add);
  const cards = await Promise.all([...groups.values()].map(async (story) => {
    const { data: signed } = await supabase.storage.from("home-stories").createSignedUrl(story.image_path, 900);
    if (!signed?.signedUrl) return null;
    const tile = el("a", "ng-story-tile");
    tile.href = "stories/viewer.html?story=" + encodeURIComponent(story.id);
    if (story.media_type === "video") {
      const video = el("video", "ng-story-tile-video");
      video.src = signed.signedUrl; video.muted = true; video.playsInline = true; video.preload = "metadata";
      video.setAttribute("aria-hidden", "true");
      tile.append(video, el("span", "ng-story-video-mark", "▶"));
    } else {
      const img = el("img");
      img.src = signed.signedUrl; img.alt = ""; img.loading = "lazy";
      tile.append(img);
    }
    tile.append(el("span", "ng-story-tile-author", story.author_label || "NEXTGEN Member"));
    return tile;
  }));
  root.append(...cards.filter(Boolean));
}
loadStories().catch(() => {
  if (root) root.replaceChildren(el("p", "ng-story-hint", "Stories could not be loaded."));
});
