import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const supabase = cfg.url && cfg.publishableKey ? createClient(cfg.url, cfg.publishableKey) : null;
const $ = (id) => document.getElementById(id);
const allowed = new Set(["image/jpeg","image/png","image/webp"]);
let user = null, previewUrl = null, busy = false;
function show(message, bad = false) { $("storyStatus").textContent = message; $("storyStatus").dataset.state = bad ? "error" : "ok"; }
async function init() {
  if (!supabase) { show("NEXTGEN Supabase configuration is missing.", true); $("storyForm").hidden = true; return; }
  const { data } = await supabase.auth.getUser();
  user = data?.user || null;
  if (!user) { show("Sign in to create a story.", true); $("storyForm").hidden = true; return; }
  $("storyForm").addEventListener("submit", publish);
  $("storyImage").addEventListener("change", preview);
}
function preview() {
  const file = $("storyImage").files?.[0];
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = null;
  $("storyPreview").replaceChildren();
  if (!file) return;
  if (!allowed.has(file.type) || file.size > 1024 * 1024) {
    $("storyImage").value = "";
    show("Choose a JPG, PNG, or WebP image up to 1 MB.", true);
    return;
  }
  previewUrl = URL.createObjectURL(file);
  const img = document.createElement("img");
  img.src = previewUrl;
  img.alt = "Story preview";
  $("storyPreview").append(img);
}
async function publish(event) {
  event.preventDefault();
  if (!user || busy) return;
  const file = $("storyImage").files?.[0];
  if (!file || !allowed.has(file.type) || file.size > 1024 * 1024) {
    show("Choose one JPG, PNG, or WebP image up to 1 MB.", true);
    return;
  }
  const caption = $("storyCaption").value.trim();
  if (caption.length > 500) { show("Caption is limited to 500 characters.", true); return; }
  busy = true;
  $("storyPublish").disabled = true;
  const ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
  const path = user.id + "/" + crypto.randomUUID() + "." + ext;
  show("Uploading your story securely…");
  const upload = await supabase.storage.from("home-stories").upload(path, file, {
    cacheControl: "900", contentType: file.type, upsert: false
  });
  if (upload.error) {
    busy = false; $("storyPublish").disabled = false;
    show("Story upload failed. The Stories storage migration may not be active.", true);
    return;
  }
  const inserted = await supabase.from("home_feed_stories").insert({
    user_id: user.id, caption, image_path: path, audience: $("storyAudience").value
  }).select("id").single();
  if (inserted.error) {
    await supabase.storage.from("home-stories").remove([path]);
    busy = false; $("storyPublish").disabled = false;
    show("Story could not be published. Check the approved Stories migration.", true);
    return;
  }
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  location.href = "viewer.html?story=" + encodeURIComponent(inserted.data.id);
}
init().catch(() => show("Story editor could not be initialized.", true));
