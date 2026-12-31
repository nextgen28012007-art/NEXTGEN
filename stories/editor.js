import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const supabase = cfg.url && cfg.publishableKey ? createClient(cfg.url, cfg.publishableKey) : null;
const $ = (id) => document.getElementById(id);
const IMAGE_TYPES = new Set(["image/jpeg","image/png","image/webp"]);
const VIDEO_TYPES = new Set(["video/mp4","video/webm"]);
const MAX_IMAGE_BYTES = 1024 * 1024;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
const MAX_VIDEO_SECONDS = 60;
let user = null, previewUrl = null, busy = false, selectedType = null;

function show(message, bad = false) {
  $("storyStatus").textContent = message;
  $("storyStatus").dataset.state = bad ? "error" : "ok";
}
function releasePreview() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = null;
}
function validateFile(file) {
  if (!file) throw new Error("Choose a photo or video for your story.");
  if (IMAGE_TYPES.has(file.type)) {
    if (file.size > MAX_IMAGE_BYTES) throw new Error("Images must be 1 MB or smaller.");
    return "image";
  }
  if (VIDEO_TYPES.has(file.type)) {
    if (file.size > MAX_VIDEO_BYTES) throw new Error("Videos must be 25 MB or smaller.");
    return "video";
  }
  throw new Error("Choose a JPG, PNG, WebP, MP4, or WebM file.");
}
function getVideoDuration(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const duration = video.duration;
      URL.revokeObjectURL(url);
      if (!Number.isFinite(duration) || duration <= 0 || duration > MAX_VIDEO_SECONDS) {
        reject(new Error("Videos must be 60 seconds or shorter."));
      } else resolve(duration);
    };
    video.onerror = () => { URL.revokeObjectURL(url); reject(new Error("This video file could not be read.")); };
    video.src = url;
  });
}
async function preview() {
  const file = $("storyImage").files?.[0];
  releasePreview();
  $("storyPreview").replaceChildren();
  selectedType = null;
  if (!file) return;
  try {
    selectedType = validateFile(file);
    if (selectedType === "video") await getVideoDuration(file);
    previewUrl = URL.createObjectURL(file);
    const media = document.createElement(selectedType === "video" ? "video" : "img");
    media.src = previewUrl;
    media.alt = selectedType === "video" ? "Story video preview" : "Story photo preview";
    if (selectedType === "video") { media.muted = true; media.playsInline = true; media.controls = true; }
    $("storyPreview").append(media);
    show(selectedType === "video" ? "Video ready · up to 60 seconds · 25 MB maximum." : "Photo ready · 1 MB maximum.");
  } catch (error) {
    $("storyImage").value = "";
    show(error.message, true);
  }
}
async function publish(event) {
  event.preventDefault();
  if (!user || busy) return;
  const file = $("storyImage").files?.[0];
  let mediaType;
  try {
    mediaType = validateFile(file);
    if (mediaType === "video") await getVideoDuration(file);
  } catch (error) { show(error.message, true); return; }
  const caption = $("storyCaption").value.trim();
  if (caption.length > 500) { show("Caption is limited to 500 characters.", true); return; }
  busy = true;
  $("storyPublish").disabled = true;
  const ext = file.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g, "") || (mediaType === "video" ? "mp4" : "jpg");
  const path = user.id + "/" + crypto.randomUUID() + "." + ext;
  show("Uploading your story securely…");
  const upload = await supabase.storage.from("home-stories").upload(path, file, {
    cacheControl: "900", contentType: file.type, upsert: false
  });
  if (upload.error) {
    busy = false; $("storyPublish").disabled = false;
    show("Story upload failed. The approved Stories migration must be applied first.", true);
    return;
  }
  const inserted = await supabase.from("home_feed_stories").insert({
    user_id: user.id, caption, image_path: path, media_type: mediaType, audience: $("storyAudience").value
  }).select("id").single();
  if (inserted.error) {
    await supabase.storage.from("home-stories").remove([path]);
    busy = false; $("storyPublish").disabled = false;
    show("Story could not be published. Check the approved Stories migration.", true);
    return;
  }
  releasePreview();
  location.href = "viewer.html?story=" + encodeURIComponent(inserted.data.id);
}
async function init() {
  if (!supabase) { show("NEXTGEN Supabase configuration is missing.", true); $("storyForm").hidden = true; return; }
  const { data } = await supabase.auth.getUser();
  user = data?.user || null;
  if (!user) { show("Sign in to create a story.", true); $("storyForm").hidden = true; return; }
  $("storyForm").addEventListener("submit", publish);
  $("storyImage").addEventListener("change", preview);
  window.addEventListener("pagehide", releasePreview, { once: true });
}
init().catch(() => show("Story editor could not be initialized.", true));
