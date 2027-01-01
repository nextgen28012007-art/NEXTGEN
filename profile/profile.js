import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm";

const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const root = document.getElementById("profileEditor");
const statusEl = document.getElementById("profileStatus");
const form = document.getElementById("profileForm");
const emailEl = document.getElementById("profileEmail");
const interestsEl = document.getElementById("profileInterests");
const backgroundEl = document.getElementById("profileBackground");
const bioEl = document.getElementById("profileBio");
const languageEl = document.getElementById("profileLanguage");
const saveButton = document.getElementById("saveProfile");
const avatarInput = document.getElementById("profileAvatarInput");
const coverInput = document.getElementById("profileCoverInput");
const avatarPreview = document.getElementById("profileAvatarPreview");
const coverPreview = document.getElementById("profileCoverPreview");
const MAX_PROFILE_IMAGE_BYTES = 2 * 1024 * 1024;
const PROFILE_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const client = cfg.url && cfg.publishableKey ? createClient(cfg.url, cfg.publishableKey) : null;

function setStatus(message, error = false) {
  statusEl.textContent = message;
  statusEl.dataset.state = error ? "error" : "success";
}
function textNode(tag, value, className = "") {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = value || "";
  return node;
}


function previewSelectedFile(input, image, kind) {
  const file = input.files?.[0];
  if (!file) return;
  if (!PROFILE_IMAGE_TYPES.has(file.type) || file.size > MAX_PROFILE_IMAGE_BYTES) {
    input.value = "";
    setStatus("Choose a JPG, PNG or WebP " + kind + " image up to 2 MB.", true);
    return;
  }
  const oldUrl = image.dataset.objectUrl;
  if (oldUrl) URL.revokeObjectURL(oldUrl);
  const url = URL.createObjectURL(file);
  image.dataset.objectUrl = url;
  image.src = url;
  image.hidden = false;
}
function extensionFor(file) {
  return file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
}
async function uploadProfileImage(file, userId, kind) {
  if (!file) return null;
  if (!PROFILE_IMAGE_TYPES.has(file.type) || file.size > MAX_PROFILE_IMAGE_BYTES) {
    throw new Error("Choose a JPG, PNG or WebP image up to 2 MB.");
  }
  const path = userId + "/" + kind + "-" + Date.now() + "." + extensionFor(file);
  const { error } = await client.storage.from("profile-media").upload(path, file, {
    contentType: file.type, cacheControl: "3600", upsert: false
  });
  if (error) throw error;
  return path;
}
async function showSavedProfileImage(path, image, alt) {
  if (!path) return;
  const { data, error } = await client.storage.from("profile-media").createSignedUrl(path, 3600);
  if (!error && data?.signedUrl) {
    image.src = data.signedUrl;
    image.alt = alt;
    image.hidden = false;
  }
}

async function loadOwnPosts(userId) {
  const postsHost = document.getElementById("profilePosts");
  const photosHost = document.getElementById("profilePhotos");
  const { data: posts, error } = await client.from("home_feed_posts")
    .select("id,body,image_path,audience,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) {
    postsHost.textContent = "Your posts could not be loaded. Please refresh to retry.";
    photosHost.textContent = "Your photos could not be loaded. Please refresh to retry.";
    return;
  }
  const ownPosts = posts || [];
  postsHost.replaceChildren();
  photosHost.replaceChildren();
  if (!ownPosts.length) {
    postsHost.append(textNode("p", "You haven't shared a post yet."));
    photosHost.append(textNode("p", "You haven't shared a photo yet."));
    return;
  }
  const photoPosts = ownPosts.filter(post => post.image_path);
  for (const post of ownPosts) {
    const card = document.createElement("article");
    card.className = "ng-profile-post";
    const audience = post.audience === "friends" ? "Friends" : post.audience === "only_me" ? "Only Me" : "Public";
    card.append(textNode("small", audience + " · " + new Date(post.created_at).toLocaleString(), "ng-profile-post-meta"));
    if (post.body) card.append(textNode("p", post.body, "ng-profile-post-body"));
    if (post.image_path) {
      const { data: signed, error: signedError } = await client.storage.from("home-feed")
        .createSignedUrl(post.image_path, 3600);
      if (!signedError && signed?.signedUrl) {
        const image = document.createElement("img");
        image.src = signed.signedUrl;
        image.alt = "Photo from your NEXTGEN post";
        image.loading = "lazy";
        image.className = "ng-profile-post-image";
        card.append(image);
      } else {
        card.append(textNode("p", "This photo is temporarily unavailable.", "ng-profile-post-meta"));
      }
    }
    postsHost.append(card);
  }
  if (!photoPosts.length) {
    photosHost.append(textNode("p", "You haven't shared a photo yet."));
  } else {
    for (const post of photoPosts) {
      const { data: signed, error: signedError } = await client.storage.from("home-feed")
        .createSignedUrl(post.image_path, 3600);
      if (signedError || !signed?.signedUrl) continue;
      const image = document.createElement("img");
      image.src = signed.signedUrl;
      image.alt = "Photo you shared on NEXTGEN";
      image.loading = "lazy";
      image.className = "ng-profile-gallery-image";
      photosHost.append(image);
    }
    if (!photosHost.childElementCount) photosHost.append(textNode("p", "Your photos are temporarily unavailable."));
  }
}

async function initProfile() {
  if (!client) {
    setStatus("Account configuration is unavailable. Please contact NEXTGEN Support.", true);
    form.hidden = true;
    return;
  }
  const { data: authData, error: authError } = await client.auth.getUser();
  const user = authData?.user;
  if (authError || !user) {
    root.innerHTML = '<h2>Sign in required</h2><p>Sign in to view and edit your own profile.</p><a href="../account/auth.html">Go to sign in</a>';
    form.hidden = true;
    setStatus("You are not signed in.", true);
    return;
  }
  emailEl.textContent = user.email || "Email not available";
  const { data: profile, error } = await client.from("user_profiles")
    .select("id,display_name,bio,interests_lifestyle,personal_background,preferred_language,avatar_path,cover_path")
    .eq("id", user.id)
    .maybeSingle();
  if (error) {
    setStatus("Profile could not be loaded. Please refresh and try again.", true);
    return;
  }
  let avatarPath = profile?.avatar_path || null;
  let coverPath = profile?.cover_path || null;
  await Promise.all([
    showSavedProfileImage(avatarPath, avatarPreview, "Your profile photo"),
    showSavedProfileImage(coverPath, coverPreview, "Your cover photo")
  ]);
  interestsEl.value = profile?.interests_lifestyle || "";
  backgroundEl.value = profile?.personal_background || "";
  bioEl.value = profile?.bio || "";
  languageEl.value = profile?.preferred_language || "bn";
  document.getElementById("profileInitial").textContent =
    (profile?.display_name || user.email || "N").trim().slice(0, 1).toUpperCase();
  document.getElementById("profileAbout").textContent =
    [profile?.interests_lifestyle, profile?.personal_background, profile?.bio].filter(Boolean).join(" · ") || "Add an introduction in your profile details.";
  avatarInput.addEventListener("change", () => previewSelectedFile(avatarInput, avatarPreview, "profile"));
  coverInput.addEventListener("change", () => previewSelectedFile(coverInput, coverPreview, "cover"));
  setStatus("Your private account profile is loaded. Only your own profile can be edited here.");
  form.hidden = false;
  await loadOwnPosts(user.id);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const interests_lifestyle = interestsEl.value.trim();
    const personal_background = backgroundEl.value.trim();
    const bio = bioEl.value.trim();
    const preferred_language = languageEl.value;
    if (interests_lifestyle.length > 1000 || personal_background.length > 1000) {
      setStatus("Interests and Personal Background must each be 1,000 characters or fewer.", true);
      return;
    }
    if (bio.length > 280) {
      setStatus("Bio must be 280 characters or fewer.", true);
      bioEl.focus();
      return;
    }
    saveButton.disabled = true;
    saveButton.textContent = "Saving…";
    let uploadedAvatar = null;
    let uploadedCover = null;
    try {
      uploadedAvatar = await uploadProfileImage(avatarInput.files?.[0], user.id, "avatar");
      uploadedCover = await uploadProfileImage(coverInput.files?.[0], user.id, "cover");
    } catch (uploadError) {
      const cleanup = [uploadedAvatar, uploadedCover].filter(Boolean);
      if (cleanup.length) await client.storage.from("profile-media").remove(cleanup);
      saveButton.disabled = false;
      saveButton.textContent = "Save profile";
      setStatus(uploadError.message || "Profile photo upload failed. Please try again.", true);
      return;
    }
    const nextAvatarPath = uploadedAvatar || avatarPath;
    const nextCoverPath = uploadedCover || coverPath;
    const values = { interests_lifestyle: interests_lifestyle || null, personal_background: personal_background || null, bio: bio || null, preferred_language, avatar_path: nextAvatarPath, cover_path: nextCoverPath, updated_at: new Date().toISOString() };
    const write = profile
      ? await client.from("user_profiles").update(values).eq("id", user.id).select("id").single()
      : await client.from("user_profiles").insert({ id: user.id, ...values }).select("id").single();
    saveButton.disabled = false;
    saveButton.textContent = "Save profile";
    if (write.error) {
      const cleanup = [uploadedAvatar, uploadedCover].filter(Boolean);
      if (cleanup.length) await client.storage.from("profile-media").remove(cleanup);
      setStatus("Profile was not saved. Please try again.", true);
      return;
    }
    if (uploadedAvatar && avatarPath) await client.storage.from("profile-media").remove([avatarPath]);
    if (uploadedCover && coverPath) await client.storage.from("profile-media").remove([coverPath]);
    avatarPath = nextAvatarPath;
    coverPath = nextCoverPath;
    avatarInput.value = "";
    coverInput.value = "";
    if (uploadedAvatar) await showSavedProfileImage(avatarPath, avatarPreview, "Your profile photo");
    if (uploadedCover) await showSavedProfileImage(coverPath, coverPreview, "Your cover photo");
    setStatus("Profile saved successfully.");
    document.getElementById("profileAbout").textContent =
      [interests_lifestyle, personal_background, bio].filter(Boolean).join(" · ") || "Add an introduction in your profile details.";
  });
}
initProfile().catch(error => {
  console.error("NEXTGEN profile error", error);
  setStatus("Could not load your profile. Please try again later.", true);
});
