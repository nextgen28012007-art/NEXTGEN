import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const supabase = cfg.url && cfg.publishableKey ? createClient(cfg.url, cfg.publishableKey) : null;
const $ = (id) => document.getElementById(id);
function show(message, bad = false) { $("storyViewerStatus").textContent = message; $("storyViewerStatus").dataset.state = bad ? "error" : "ok"; }
async function init() {
  if (!supabase) { show("NEXTGEN Supabase configuration is missing.", true); return; }
  const id = new URLSearchParams(location.search).get("story");
  if (!id) { show("No story was selected.", true); return; }
  const { data: auth } = await supabase.auth.getUser();
  const user = auth?.user || null;
  const { data: story, error } = await supabase.from("home_feed_stories")
    .select("id,user_id,author_label,caption,image_path,audience,created_at,expires_at")
    .eq("id", id).maybeSingle();
  if (error || !story) { show("This story is unavailable, expired, or private.", true); return; }
  const { data: signed, error: signError } = await supabase.storage.from("home-stories").createSignedUrl(story.image_path, 900);
  if (signError || !signed?.signedUrl) { show("Story media could not be opened.", true); return; }
  $("storyViewerImage").src = signed.signedUrl;
  $("storyViewerImage").alt = "Story shared by " + (story.author_label || "NEXTGEN Member");
  $("storyViewerAuthor").textContent = story.author_label || "NEXTGEN Member";
  $("storyViewerCaption").textContent = story.caption || "";
  const expires = new Date(story.expires_at);
  $("storyViewerExpiry").textContent = "Expires " + expires.toLocaleString();
  if (user && user.id !== story.user_id) {
    await supabase.from("home_feed_story_views").upsert({
      story_id: story.id, viewer_id: user.id
    }, { onConflict: "story_id,viewer_id", ignoreDuplicates: true });
  }
  if (user?.id === story.user_id) {
    $("storyDelete").hidden = false;
    $("storyDelete").addEventListener("click", async () => {
      if (!confirm("Delete this story?")) return;
      const removed = await supabase.from("home_feed_stories").delete().eq("id", story.id).eq("user_id", user.id);
      if (removed.error) { show("Story could not be deleted.", true); return; }
      await supabase.storage.from("home-stories").remove([story.image_path]);
      location.href = "../index.html";
    });
  }
  $("storyViewerCard").hidden = false;
  show("");
}
init().catch(() => show("Story could not be opened.", true));
