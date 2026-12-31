import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.0/+esm";

const config = window.NEXTGEN_USER_PANEL_CONFIG || {};
const $ = selector => document.querySelector(selector);
const feed = $("#feed-list");
const form = $("#post-form");
const status = $("#post-status");
const bodyInput = $("#post-body");
const audienceInput = $("#post-audience");
const loadMoreButton = $("#load-more");
const PAGE_SIZE = 12;
const MAX_IMAGE_BYTES = 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
let previewUrl = null;
const DRAFT_KEY = "nextgen.home-feed.draft.v1";
let db, user, cursor = null, loading = false, publishing = false, feedChannel = null;

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const showStatus = (message, success = false) => {
  status.textContent = message;
  status.classList.toggle("success", success);
};
const relativeDate = value => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const days = Math.round((date.getTime() - Date.now()) / 86400000);
  return new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }).format(days, "day");
};
const postUrl = id => new URL("./post.html?id=" + encodeURIComponent(id), location.href).href;

function renderPost(post) {
  const likes = post.home_feed_likes || [];
  const comments = post.home_feed_comments || [];
  const liked = likes.some(item => item.user_id === user.id);
  const isOwner = post.user_id === user.id;
  return `<article class="post-card" data-post="${escapeHTML(post.id)}">
    <header class="post-head"><span class="avatar" aria-hidden="true">${escapeHTML((post.author_label || "N").slice(0, 1).toUpperCase())}</span>
      <div><div class="post-author">${escapeHTML(post.author_label || "NEXTGEN Member")}</div>
      <div class="post-meta"><time datetime="${escapeHTML(post.created_at)}">${escapeHTML(relativeDate(post.created_at))}</time> · ${escapeHTML(post.audience || "Public")}</div></div>
    </header>
    <p class="post-body">${escapeHTML(post.body)}</p>
    ${post.image_url ? `<img class="feed-post-image" src="${escapeHTML(post.image_url)}" alt="Photo shared in this post" loading="lazy">` : ""}
    <div class="post-actions">
      <button type="button" data-like aria-pressed="${liked}" aria-label="${liked ? "Unlike" : "Like"} this post">${liked ? "Liked" : "Like"} · <span data-like-count>${likes.length}</span></button>
      <button type="button" data-comment-toggle aria-expanded="false">Comment · ${comments.length}</button>
      <a class="quiet-button" href="./post.html?id=${encodeURIComponent(post.id)}">View post</a>
      <button type="button" data-share>Share</button>
      ${isOwner ? '<button type="button" data-edit-post>Edit</button><button type="button" data-delete-post>Delete</button>' : '<button type="button" data-report-post>Report</button>'}
    </div>
    <form data-comment-form hidden>
      <label class="sr-only" for="comment-${escapeHTML(post.id)}">Write a comment</label>
      <textarea id="comment-${escapeHTML(post.id)}" name="body" maxlength="1000" placeholder="Write a comment…" required></textarea>
      <button class="secondary" type="submit">Comment</button>
      <p class="status" data-comment-status role="status"></p>
    </form>
    <div class="comment-preview">${comments.map(comment => `<p class="post-meta"><strong>${escapeHTML(comment.author_label || "Member")}:</strong> ${escapeHTML(comment.body)}</p>`).join("")}</div>
  </article>`;
}

function renderFeedError(message) {
  feed.replaceChildren();
  const box = document.createElement("div");
  box.className = "empty";
  const text = document.createElement("p");
  text.textContent = message;
  const retry = document.createElement("button");
  retry.type = "button";
  retry.className = "secondary";
  retry.textContent = "Try again";
  retry.addEventListener("click", () => loadFeed(true));
  box.append(text, retry);
  feed.append(box);
}

async function loadFeed(reset = false) {
  if (loading) return;
  loading = true;
  if (reset) {
    cursor = null;
    loadMoreButton.hidden = true;
    feed.innerHTML = '<div class="panel loading" role="status">Loading your feed…</div>';
  } else {
    loadMoreButton.disabled = true;
    loadMoreButton.textContent = "Loading…";
  }
  try {
    let query = db.from("home_feed_posts")
      .select("id,user_id,author_label,body,image_path,audience,created_at,home_feed_likes(user_id),home_feed_comments(id,user_id,author_label,body,created_at)")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(PAGE_SIZE);
    if (cursor) {
      query = query.or(`created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`);
    }
    const { data, error } = await query;
    if (error) throw error;
    if (reset) feed.replaceChildren();
    if (!data?.length && reset) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "No posts are available yet. Share an update to start the conversation.";
      feed.append(empty);
    } else {
      for (const post of data || []) { post.image_url = await getPostImageUrl(post.image_path); feed.insertAdjacentHTML("beforeend", renderPost(post)); }
    }
    cursor = data?.length ? { created_at: data[data.length - 1].created_at, id: data[data.length - 1].id } : cursor;
    loadMoreButton.hidden = !data || data.length < PAGE_SIZE;
  } catch (error) {
    console.error("Home feed load failed", error);
    if (reset) renderFeedError("Your feed could not be loaded. Your saved draft is safe; please try again.");
    else showStatus("More posts could not be loaded. Please try again.");
  } finally {
    loading = false;
    loadMoreButton.disabled = false;
    loadMoreButton.textContent = "Load more";
  }
}

async function publishPost(event) {
  event.preventDefault();
  if (publishing) return;
  const body = bodyInput.value.trim();
  const file = $("#post-photo")?.files?.[0] || null;
  if (!body && !file) { showStatus("Write something or attach a photo before publishing."); bodyInput.focus(); return; }
  if (file && (!ALLOWED_IMAGE_TYPES.has(file.type) || file.size > MAX_IMAGE_BYTES)) { showStatus("Choose a JPG, PNG or WebP image up to 1 MB."); return; }
  publishing = true;
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  showStatus(file ? "Uploading photo and publishing…" : "Publishing your post…");
  let imagePath = null;
  try {
    if (file) {
      const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
      imagePath = user.id + "/" + crypto.randomUUID() + "." + extension;
      const { error: uploadError } = await db.storage.from("home-feed").upload(imagePath, file, { contentType: file.type, cacheControl: "3600", upsert: false });
      if (uploadError) throw uploadError;
    }
    const { error } = await db.from("home_feed_posts").insert({ user_id: user.id, body, image_path: imagePath, audience: audienceInput.value });
    if (error) throw error;
    bodyInput.value = "";
    const photoInput = $("#post-photo"); if (photoInput) photoInput.value = "";
    clearPhotoPreview();
    localStorage.removeItem(DRAFT_KEY);
    updateComposerCount();
    showStatus("Your post has been published.", true);
    await loadFeed(true);
  } catch (error) {
    if (imagePath) await db.storage.from("home-feed").remove([imagePath]);
    console.error("Post publish failed", error);
    showStatus(error.message || "Your post could not be published. Your draft has been kept.");
  } finally {
    publishing = false;
    button.disabled = false;
  }
}

function updateComposerCount() {
  const counter = $("#post-character-count");
  if (counter) counter.textContent = `${bodyInput.value.length}/3000`;
}

function bindFeedActions() {
  feed.addEventListener("click", async event => {
    const card = event.target.closest("[data-post]");
    if (!card) return;
    const id = card.dataset.post;
    const commentToggle = event.target.closest("[data-comment-toggle]");
    if (commentToggle) {
      const commentForm = card.querySelector("[data-comment-form]");
      commentForm.hidden = !commentForm.hidden;
      commentToggle.setAttribute("aria-expanded", String(!commentForm.hidden));
      if (!commentForm.hidden) commentForm.querySelector("textarea")?.focus();
      return;
    }
    if (event.target.closest("[data-share]")) {
      try {
        if (navigator.share) await navigator.share({ title: "NEXTGEN post", url: postUrl(id) });
        else {
          await navigator.clipboard.writeText(postUrl(id));
          showStatus("Post link copied. The post's original audience settings are unchanged.", true);
        }
      } catch (error) {
        if (error.name !== "AbortError") showStatus("Sharing is unavailable in this browser. Open View post to copy its address.");
      }
      return;
    }
    if (event.target.closest("[data-edit-post]")) {
      const previous = card.querySelector(".post-body").textContent;
      const next = prompt("Edit your post", previous);
      if (next === null) return;
      if (!next.trim()) { showStatus("A post cannot be empty."); return; }
      const button = event.target.closest("[data-edit-post]");
      button.disabled = true;
      try {
        const { error } = await db.from("home_feed_posts").update({ body: next.trim() }).eq("id", id).eq("user_id", user.id);
        if (error) throw error;
        await loadFeed(true);
        showStatus("Your post was updated.", true);
      } catch (error) {
        showStatus(error.message || "Your post could not be updated.");
      } finally { button.disabled = false; }
      return;
    }
    if (event.target.closest("[data-report-post]")) {
      if (card.dataset.reportBusy === "true") return;
      const reason = prompt("Report reason: spam, harassment, hate, misinformation, or other", "spam");
      if (reason === null) return;
      const normalized = reason.trim().toLowerCase();
      if (!["spam", "harassment", "hate", "misinformation", "other"].includes(normalized)) { showStatus("Choose a valid report reason."); return; }
      const details = (prompt("Optional details (up to 1,000 characters)", "") || "").trim();
      if (details.length > 1000) { showStatus("Report details are limited to 1,000 characters."); return; }
      card.dataset.reportBusy = "true";
      try { const { error } = await db.from("home_feed_reports").insert({ post_id: id, reporter_id: user.id, reason: normalized, details }); if (error) throw error; showStatus("Report submitted for review.", true); }
      catch (error) { showStatus(error.code === "23505" ? "You have already reported this post." : (error.message || "Your report could not be submitted.")); }
      finally { delete card.dataset.reportBusy; }
      return;
    }
    if (event.target.closest("[data-delete-post]")) {
      if (!confirm("Delete this post? This action cannot be undone.")) return;
      const button = event.target.closest("[data-delete-post]");
      button.disabled = true;
      try {
        const { error } = await db.from("home_feed_posts").delete().eq("id", id).eq("user_id", user.id);
        if (error) throw error;
        await loadFeed(true);
        showStatus("Your post was deleted.", true);
      } catch (error) {
        showStatus(error.message || "Your post could not be deleted.");
      } finally { button.disabled = false; }
      return;
    }
    if (event.target.closest("[data-like]")) {
      const button = event.target.closest("[data-like]");
      button.disabled = true;
      try {
        const { data: existing, error: findError } = await db.from("home_feed_likes")
          .select("post_id").eq("post_id", id).eq("user_id", user.id).maybeSingle();
        if (findError) throw findError;
        const result = existing
          ? await db.from("home_feed_likes").delete().eq("post_id", id).eq("user_id", user.id)
          : await db.from("home_feed_likes").insert({ post_id: id, user_id: user.id });
        if (result.error) throw result.error;
        await loadFeed(true);
      } catch (error) {
        showStatus(error.message || "Your reaction could not be updated.");
      } finally { button.disabled = false; }
    }
  });

  feed.addEventListener("submit", async event => {
    const commentForm = event.target.closest("[data-comment-form]");
    if (!commentForm) return;
    event.preventDefault();
    const commentBody = new FormData(commentForm).get("body")?.toString().trim();
    if (!commentBody) return;
    const postId = commentForm.closest("[data-post]").dataset.post;
    const button = commentForm.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const { error } = await db.from("home_feed_comments").insert({ post_id: postId, user_id: user.id, body: commentBody });
      if (error) throw error;
      await loadFeed(true);
      showStatus("Your comment was added.", true);
    } catch (error) {
      const message = commentForm.querySelector("[data-comment-status]");
      message.textContent = error.message || "Your comment could not be sent.";
    } finally { button.disabled = false; }
  });
}

async function getPostImageUrl(path) {
  if (!path) return "";
  const { data, error } = await db.storage.from("home-feed").createSignedUrl(path, 3600);
  if (error) { console.warn("Home Feed image could not be signed", error); return ""; }
  return data?.signedUrl || "";
}
function clearPhotoPreview() {
  const preview = $("#photo-preview"); if (preview) preview.replaceChildren();
  if (previewUrl) URL.revokeObjectURL(previewUrl); previewUrl = null;
}
function bindPhotoPicker() {
  const input = $("#post-photo"); if (!input) return;
  input.addEventListener("change", () => {
    clearPhotoPreview(); const file = input.files?.[0]; if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type) || file.size > MAX_IMAGE_BYTES) { input.value = ""; showStatus("Choose a JPG, PNG or WebP image up to 1 MB."); return; }
    previewUrl = URL.createObjectURL(file); const image = document.createElement("img"); image.src = previewUrl; image.alt = "Selected post photo preview"; $("#photo-preview").append(image);
    showStatus("Photo ready. It will upload securely when you publish.");
  });
}
async function init() {
  if (!config.supabaseUrl || !config.supabasePublishableKey) throw new Error("NEXTGEN public configuration is missing.");
  db = createClient(config.supabaseUrl, config.supabasePublishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  const { data, error } = await db.auth.getSession();
  if (error) throw error;
  if (!data.session) { location.replace("./auth.html"); return; }
  user = data.session.user;
  const privacyDefaults = await db.from("user_profile_privacy").select("default_post_audience").eq("user_id", user.id).maybeSingle();
  if (!privacyDefaults.error && ["public", "friends", "only_me"].includes(privacyDefaults.data?.default_post_audience)) {
    audienceInput.value = privacyDefaults.data.default_post_audience;
  } else if (privacyDefaults.error && !["PGRST205", "PGRST204", "42P01"].includes(privacyDefaults.error.code)) {
    console.warn("Privacy defaults could not be loaded", privacyDefaults.error);
  }
  $("#welcome-name").textContent = "Welcome to NEXTGEN";
  const savedDraft = localStorage.getItem(DRAFT_KEY);
  if (savedDraft) bodyInput.value = savedDraft;
  bodyInput.addEventListener("input", () => {
    localStorage.setItem(DRAFT_KEY, bodyInput.value);
    updateComposerCount();
  });
  updateComposerCount();
  form.addEventListener("submit", publishPost);
  bindPhotoPicker();
  $("#refresh-feed").addEventListener("click", () => loadFeed(true));
  loadMoreButton.addEventListener("click", () => loadFeed(false));
  bindFeedActions();
  await loadFeed(true);
  feedChannel = db.channel("home-feed-" + user.id)
    .on("postgres_changes", { event: "*", schema: "public", table: "home_feed_posts" }, () => loadFeed(true))
    .subscribe();
  window.addEventListener("pagehide", () => {
    if (feedChannel) db.removeChannel(feedChannel);
  }, { once: true });
}

init().catch(error => {
  console.error("NEXTGEN Home initialization failed", error);
  renderFeedError("NEXTGEN could not start. Please refresh or sign in again. If the problem continues, check your account configuration.");
});
