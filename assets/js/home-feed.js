import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const supabase = cfg.url && cfg.publishableKey
  ? createClient(cfg.url, cfg.publishableKey)
  : null;
const $ = (id) => document.getElementById(id);
const MAX_IMAGE_BYTES = 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
let currentUser = null;
let previewUrl = null;
let busy = false;
let feedChannel = null;
let feedRefreshTimer = null;
let feedLoadSequence = 0;
let feedCursor = null;
let feedMode = "for_you";

function status(message, error = false) {
  const el = $("composerNotice");
  if (el) {
    el.textContent = message;
    el.dataset.state = error ? "error" : "ok";
  }
}
function make(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}
function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
}
function setComposerEnabled(enabled) {
  $("postText").disabled = !enabled;
  $("postPhoto").disabled = !enabled;
  $("postAudience").disabled = !enabled;
  $("postComposer").querySelector('button[type="submit"]').disabled = !enabled;
  $("uploadStatus").textContent = enabled
    ? "Choose who can see each post before publishing."
    : "Sign in to NEXTGEN to publish a post.";
}
function selectedImage() {
  const file = $("postPhoto").files?.[0] || null;
  if (!file) return null;
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Choose a JPG, PNG, or WebP image.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image must be 1 MB or smaller.");
  }
  return file;
}
function renderPreview() {
  const root = $("photoPreview");
  root.replaceChildren();
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = null;
  try {
    const file = selectedImage();
    if (!file) {
      root.hidden = true;
      status("");
      return;
    }
    previewUrl = URL.createObjectURL(file);
    const image = make("img");
    image.src = previewUrl;
    image.alt = "Selected image preview";
    root.append(image);
    root.hidden = false;
    status("Image ready. It will be uploaded securely when you publish.");
  } catch (error) {
    $("postPhoto").value = "";
    root.hidden = true;
    status(error.message, true);
  }
}
function publicImageUrl(path) {
  if (!path) return "";
  return supabase.storage.from("home-feed").getPublicUrl(path).data.publicUrl;
}
function renderComments(container, comments, postId) {
  container.replaceChildren();
  if (!comments.length) {
    container.append(make("p", "ng-comment-empty", "No comments yet."));
    return;
  }
  comments.forEach((comment) => {
    const item = make("div", "ng-comment" + (comment.parent_comment_id ? " ng-comment-reply" : ""));
    item.dataset.commentId = comment.id;
    item.append(
      make("strong", "", comment.author_label || "NEXTGEN Member"),
      make("p", "", comment.body),
      make("time", "", formatDate(comment.created_at))
    );
    const actions = make("div", "ng-comment-actions");
    if (currentUser) {
      const reply = make("button", "ng-comment-action", "Reply");
      reply.type = "button";
      reply.addEventListener("click", () => {
        const input = document.querySelector("#post-" + postId + " .ng-comment-input");
        if (!input) return;
        input.dataset.replyTo = comment.id;
        input.placeholder = "Replying to " + (comment.author_label || "comment") + "…";
        input.focus();
      });
      actions.append(reply);
    }
    if (currentUser?.id === comment.user_id) {
      const edit = make("button", "ng-comment-action", "Edit");
      edit.type = "button";
      edit.addEventListener("click", async () => {
        const body = window.prompt("Edit your comment", comment.body);
        if (body === null) return;
        const nextBody = body.trim();
        if (!nextBody || nextBody.length > 1000) {
          status("Comments must contain 1–1,000 characters.", true);
          return;
        }
        const { error } = await supabase.from("home_feed_comments").update({ body: nextBody }).eq("id", comment.id);
        if (error) { status("Comment could not be updated.", true); return; }
        await loadFeed();
      });
      const remove = make("button", "ng-comment-action ng-comment-delete", "Delete");
      remove.type = "button";
      remove.addEventListener("click", async () => {
        if (!window.confirm("Delete this comment and its replies?")) return;
        const { error } = await supabase.from("home_feed_comments").delete().eq("id", comment.id);
        if (error) { status("Comment could not be deleted.", true); return; }
        await loadFeed();
      });
      actions.append(edit, remove);
    }
    if (actions.childElementCount) item.append(actions);
    container.append(item);
  });
}
function makePost(post, likes, comments, savedIds = new Set()) {
  const card = make("article", "ng-post");
  card.id = "post-" + post.id;
  card.dataset.postId = post.id;

  const head = make("header", "ng-post-head");
  const identity = make("div", "ng-post-author");
  identity.append(
    make("span", "ng-post-avatar", (post.author_label || "N").trim().slice(0, 1).toUpperCase()),
    make("span", "ng-post-author-copy",
      post.author_label || "NEXTGEN Member")
  );
  const meta = make("time", "ng-post-time", formatDate(post.created_at));
  head.append(identity, meta);
  card.append(head);

  const audienceLabel = post.audience === "friends" ? "Friends" : post.audience === "only_me" ? "Only Me" : "Public";
  card.append(make("span", "ng-post-audience", audienceLabel));
  if (post.body) card.append(make("p", "ng-post-body", post.body));
  if (post.image_path) {
    const image = make("img", "ng-post-image");
    image.src = post.image_url || "";
    image.alt = "Photo shared in a NEXTGEN post";
    image.hidden = !post.image_url;
    image.loading = "lazy";
    card.append(image);
  }

  if (currentUser) {
    const menu = make("details", "ng-post-menu");
    const menuTrigger = make("summary", "", "⋯");
    menuTrigger.setAttribute("aria-label", "Post options");
    menu.append(menuTrigger);
    const menuPanel = make("div", "ng-post-menu-panel");
    const addMenuAction = (label, handler, danger = false) => {
      const button = make("button", danger ? "ng-post-menu-item is-danger" : "ng-post-menu-item", label);
      button.type = "button";
      button.addEventListener("click", async () => {
        menu.open = false;
        await handler();
      });
      menuPanel.append(button);
    };
    if (currentUser.id === post.user_id) {
      addMenuAction("Edit post", () => editPost(post));
      addMenuAction("Change audience", () => changePostAudience(post));
      addMenuAction("Delete post", () => deletePost(post), true);
    } else {
      addMenuAction("Interested", () => savePostFeedback(post, "interested"));
      addMenuAction("Not interested", () => savePostFeedback(post, "not_interested"));
      addMenuAction("Hide this post", () => savePostFeedback(post, "hidden"));
      addMenuAction("Report post", () => reportPost(post), true);
    }
    addMenuAction(savedIds.has(post.id) ? "Remove saved post" : "Save post",
      () => toggleSavedPost(post, savedIds.has(post.id)));
    menu.append(menuPanel);
    head.append(menu);
  }

  const actions = make("div", "ng-post-actions");
  const myReaction = likes.find((like) => like.user_id === currentUser?.id) || null;
  const liked = Boolean(myReaction);
  const reactionSelect = make("select", "ng-reaction-select");
  [["like","Like"],["love","Love"],["celebrate","Celebrate"],["support","Support"],["insightful","Insightful"]]
    .forEach(([value,label]) => {
      const option = make("option", "", label);
      option.value = value;
      option.selected = (myReaction?.reaction || "like") === value;
      reactionSelect.append(option);
    });
  reactionSelect.disabled = !currentUser;
  reactionSelect.setAttribute("aria-label", "Choose a reaction");
  const likeButton = make("button", "ng-post-action" + (liked ? " is-liked" : ""),
    (liked ? "♥ " + (myReaction.reaction || "Liked") : "♡ React") + " · " + likes.length);
  likeButton.type = "button";
  likeButton.disabled = !currentUser;
  likeButton.addEventListener("click", () => toggleLike(post.id, myReaction?.reaction || null, reactionSelect.value, likeButton));

  const commentButton = make("button", "ng-post-action", "Comment · " + comments.length);
  commentButton.type = "button";
  const shareButton = make("button", "ng-post-action", "Share link");
  shareButton.type = "button";
  shareButton.addEventListener("click", () => sharePost(post.id));

  actions.append(reactionSelect, likeButton, commentButton, shareButton);
  card.append(actions);

  const discussion = make("section", "ng-post-discussion");
  discussion.hidden = true;
  const commentList = make("div", "ng-comments");
  renderComments(commentList, comments, post.id);
  discussion.append(commentList);

  const form = make("form", "ng-comment-form");
  const input = make("input", "ng-comment-input");
  input.type = "text";
  input.maxLength = 1000;
  input.placeholder = currentUser ? "Write a text comment…" : "Sign in to comment";
  input.disabled = !currentUser;
  input.required = true;
  input.setAttribute("aria-label", "Write a text comment");
  const submit = make("button", "ng-comment-submit", "Send");
  submit.type = "submit";
  submit.disabled = !currentUser;
  form.append(input, submit);
  form.addEventListener("submit", (event) => addComment(event, post.id, input, submit));
  discussion.append(form);
  commentButton.addEventListener("click", () => {
    discussion.hidden = !discussion.hidden;
    if (!discussion.hidden) input.focus();
  });
  card.append(discussion);
  return card;
}
async function loadFeed({ append = false } = {}) {
  const root = $("feedList");
  const sequence = ++feedLoadSequence;
  if (!append) {
    feedCursor = null;
    root.replaceChildren(make("p", "ng-feed-loading", "Loading posts…"));
  }
  const moreButton = $("loadMorePosts");
  if (!supabase) {
    root.replaceChildren(make("p", "ng-feed-error", "NEXTGEN Supabase configuration is missing."));
    if (moreButton) moreButton.hidden = true;
    return;
  }
  if (moreButton) moreButton.disabled = true;
  let feedQuery = supabase.from("home_feed_posts")
    .select("id,user_id,author_label,body,image_path,audience,created_at")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (append && feedCursor) {
    feedQuery = feedQuery.or(
      "created_at.lt." + feedCursor.created_at +
      ",and(created_at.eq." + feedCursor.created_at + ",id.lt." + feedCursor.id + ")"
    );
  }
  const { data: posts, error } = await feedQuery.limit(60);
  if (sequence !== feedLoadSequence) return;
  if (error) {
    if (!append) root.replaceChildren(make("p", "ng-feed-error", "Feed could not load. The approved database migration must be applied first."));
    if (moreButton) moreButton.disabled = false;
    return;
  }
  const list = posts || [];
  const pageCount = list.length;
  if (pageCount) {
    const lastPost = list[pageCount - 1];
    feedCursor = { created_at: lastPost.created_at, id: lastPost.id };
  }
  const requestedId = append ? null : new URLSearchParams(location.search).get("post");
  if (requestedId && !list.some((post) => post.id === requestedId)) {
    const { data: requestedPost } = await supabase
      .from("home_feed_posts")
      .select("id,user_id,author_label,body,image_path,audience,created_at")
      .eq("id", requestedId)
      .maybeSingle();
    if (sequence !== feedLoadSequence) return;
    if (requestedPost) list.unshift(requestedPost);
  }
  if (sequence !== feedLoadSequence) return;
  await Promise.all(list.map(async (post) => {
    post.image_url = null;
    if (!post.image_path) return;
    const { data: signed, error: signError } = await supabase.storage.from("home-feed").createSignedUrl(post.image_path, 3600);
    if (!signError) post.image_url = signed?.signedUrl || null;
  }));
  if (sequence !== feedLoadSequence) return;
  if (!list.length && !append) {
    root.replaceChildren(make("div", "ng-empty-feed",
      "No posts yet. Be the first to share something with NEXTGEN."));
    if (moreButton) { moreButton.hidden = true; moreButton.disabled = false; }
    return;
  }
  if (!list.length && append) {
    if (moreButton) { moreButton.hidden = true; moreButton.disabled = false; }
    return;
  }
  const ids = list.map((post) => post.id);
  const [likeResult, commentResult] = await Promise.all([
    supabase.from("home_feed_likes").select("post_id,user_id,reaction").in("post_id", ids),
    supabase.from("home_feed_comments")
      .select("id,post_id,user_id,author_label,body,parent_comment_id,created_at")
      .in("post_id", ids).order("created_at", { ascending: true }).limit(300)
  ]);
  if (sequence !== feedLoadSequence) return;
  if (likeResult.error || commentResult.error) {
    if (!append) root.replaceChildren(make("p", "ng-feed-error", "Post reactions or comments could not be loaded. Check the feed migration and access policies."));
    if (moreButton) moreButton.disabled = false;
    return;
  }
  const likesByPost = new Map();
  const commentsByPost = new Map();
  (likeResult.data || []).forEach((like) => {
    if (!likesByPost.has(like.post_id)) likesByPost.set(like.post_id, []);
    likesByPost.get(like.post_id).push(like);
  });
  (commentResult.data || []).forEach((comment) => {
    if (!commentsByPost.has(comment.post_id)) commentsByPost.set(comment.post_id, []);
    commentsByPost.get(comment.post_id).push(comment);
  });
  let visibleList = list;
  if (currentUser) {
    const feedbackResult = await supabase.from("home_feed_feedback")
      .select("post_id,action,updated_at")
      .eq("user_id", currentUser.id)
      .order("updated_at", { ascending: false })
      .limit(100);
    if (sequence !== feedLoadSequence) return;
    if (!feedbackResult.error && feedbackResult.data?.length) {
      const feedback = feedbackResult.data;
      const hiddenIds = new Set(feedback.filter((item) => item.action === "hidden").map((item) => item.post_id));
      visibleList = visibleList.filter((post) => !hiddenIds.has(post.id));
      if (feedMode === "for_you") {
        const signalIds = feedback.map((item) => item.post_id);
        const signalResult = await supabase.from("home_feed_posts")
          .select("id,user_id,body")
          .in("id", signalIds);
        if (sequence !== feedLoadSequence) return;
        if (!signalResult.error) {
          const signalPosts = new Map((signalResult.data || []).map((post) => [post.id, post]));
          const positiveTerms = new Set();
          const negativeTerms = new Set();
          const authorScores = new Map();
          const actionByPost = new Map(feedback.map((item) => [item.post_id, item.action]));
          const words = (value) => (value || "").toLocaleLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || [];
          feedback.forEach((item) => {
            const signal = signalPosts.get(item.post_id);
            if (!signal) return;
            const isPositive = item.action === "interested";
            if (isPositive) authorScores.set(signal.user_id, (authorScores.get(signal.user_id) || 0) + 4);
            else if (item.action === "not_interested") authorScores.set(signal.user_id, (authorScores.get(signal.user_id) || 0) - 5);
            words(signal.body).forEach((word) => (isPositive ? positiveTerms : negativeTerms).add(word));
          });
          const score = (post) => {
            const direct = actionByPost.get(post.id);
            if (direct === "not_interested") return -1000;
            let value = authorScores.get(post.user_id) || 0;
            words(post.body).forEach((word) => {
              if (positiveTerms.has(word)) value += 2;
              if (negativeTerms.has(word)) value -= 3;
            });
            return value;
          };
          visibleList = [...visibleList].sort((a, b) =>
            score(b) - score(a) || new Date(b.created_at) - new Date(a.created_at)
          );
        }
      }
    }
  }
  if (feedMode === "latest") {
    visibleList = [...visibleList].sort((a, b) =>
      new Date(b.created_at) - new Date(a.created_at)
    );
  }
  const savedIds = new Set();
  if (currentUser && ids.length) {
    const savedResult = await supabase.from("home_feed_saved_posts")
      .select("post_id").eq("user_id", currentUser.id).in("post_id", ids);
    if (!savedResult.error) (savedResult.data || []).forEach((item) => savedIds.add(item.post_id));
  }
  if (sequence !== feedLoadSequence) return;
  if (append) {
    const existingIds = new Set([...root.querySelectorAll(".ng-post")].map((card) => card.dataset.postId));
    visibleList = visibleList.filter((post) => !existingIds.has(post.id));
  }
  const cards = visibleList.map((post) =>
    makePost(post, likesByPost.get(post.id) || [], commentsByPost.get(post.id) || [], savedIds)
  );
  if (append) root.append(...cards);
  else root.replaceChildren(...cards);
  if (moreButton) {
    moreButton.hidden = pageCount < 60;
    moreButton.disabled = false;
  }
  if (requestedId) {
    requestAnimationFrame(() => $("post-" + requestedId)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }
}
function scheduleFeedRefresh() {
  window.clearTimeout(feedRefreshTimer);
  feedRefreshTimer = window.setTimeout(() => {
    loadFeed().catch((error) => {
      console.error("Realtime Home Feed refresh failed", error);
      status("A live feed update could not be loaded. Refresh the page to retry.", true);
    });
  }, 180);
}

function subscribeToFeed() {
  if (!supabase || feedChannel) return;
  feedChannel = supabase.channel("home-feed-live-updates")
    .on("postgres_changes", {
      event: "*", schema: "public", table: "home_feed_posts"
    }, scheduleFeedRefresh)
    .on("postgres_changes", {
      event: "*", schema: "public", table: "home_feed_likes"
    }, scheduleFeedRefresh)
    .on("postgres_changes", {
      event: "*", schema: "public", table: "home_feed_comments"
    }, scheduleFeedRefresh)
    .subscribe((state) => {
      const feed = $("feedList");
      if (state === "SUBSCRIBED") {
        if (feed) feed.dataset.realtime = "connected";
        status("Live Home Feed updates connected.");
      } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
        if (feed) feed.dataset.realtime = "disconnected";
        status("Live Home Feed updates are disconnected. Refresh the page to retry.", true);
      }
    });
}

async function toggleLike(postId, currentReaction, nextReaction, button) {
  if (!currentUser || button.disabled) return;
  button.disabled = true;
  let result;
  if (currentReaction && currentReaction === nextReaction) {
    result = await supabase.from("home_feed_likes").delete()
      .eq("post_id", postId).eq("user_id", currentUser.id);
  } else if (currentReaction) {
    result = await supabase.from("home_feed_likes").update({ reaction: nextReaction })
      .eq("post_id", postId).eq("user_id", currentUser.id);
  } else {
    result = await supabase.from("home_feed_likes").insert({
      post_id: postId, user_id: currentUser.id, reaction: nextReaction
    });
  }
  if (result.error) status("Like could not be saved. Please try again.", true);
  await loadFeed();
}
async function addComment(event, postId, input, button) {
  event.preventDefault();
  const body = input.value.trim();
  if (!body || !currentUser || busy) return;
  busy = true;
  button.disabled = true;
  const { error } = await supabase.from("home_feed_comments").insert({
    post_id: postId, user_id: currentUser.id, body,
    parent_comment_id: input.dataset.replyTo || null
  });
  busy = false;
  button.disabled = false;
  if (error) {
    status("Comment could not be saved. Please try again.", true);
    return;
  }
  input.value = "";
  delete input.dataset.replyTo;
  input.placeholder = "Write a text comment…";
  await loadFeed();
  const discussion = $("post-" + postId)?.querySelector(".ng-post-discussion");
  if (discussion) discussion.hidden = false;
}
async function sharePost(postId) {
  const url = new URL(location.href);
  url.searchParams.set("post", postId);
  url.hash = "post-" + postId;
  try {
    await navigator.clipboard.writeText(url.toString());
    status("Post link copied.");
  } catch {
    status("Copy was blocked by this browser. Open the post and copy its page address.", true);
  }
}
async function editPost(post) {
  if (!currentUser || currentUser.id !== post.user_id) return;
  const body = window.prompt("Edit your post", post.body || "");
  if (body === null) return;
  const nextBody = body.trim();
  if (!nextBody && !post.image_path) { status("A post must contain text or a photo.", true); return; }
  if (nextBody.length > 3000) { status("Posts can contain up to 3,000 characters.", true); return; }
  const { error } = await supabase.from("home_feed_posts")
    .update({ body: nextBody }).eq("id", post.id).eq("user_id", currentUser.id);
  if (error) { status("Post could not be updated.", true); return; }
  status("Post updated.");
  await loadFeed();
}
async function changePostAudience(post) {
  if (!currentUser || currentUser.id !== post.user_id) return;
  const choice = window.prompt("Choose audience: public, friends, or only_me", post.audience || "public");
  if (choice === null) return;
  const audience = choice.trim().toLowerCase();
  if (!["public", "friends", "only_me"].includes(audience)) {
    status("Choose public, friends, or only_me.", true);
    return;
  }
  const { error } = await supabase.from("home_feed_posts")
    .update({ audience }).eq("id", post.id).eq("user_id", currentUser.id);
  if (error) { status("Post audience could not be changed.", true); return; }
  status("Post audience updated.");
  await loadFeed();
}
async function toggleSavedPost(post, isSaved) {
  if (!currentUser) return;
  const result = isSaved
    ? await supabase.from("home_feed_saved_posts").delete()
        .eq("user_id", currentUser.id).eq("post_id", post.id)
    : await supabase.from("home_feed_saved_posts").insert({
        user_id: currentUser.id, post_id: post.id
      });
  if (result.error) {
    status("Saved post could not be updated. Apply the pending Saved Posts migration first.", true);
    return;
  }
  status(isSaved ? "Post removed from Saved Posts." : "Post saved privately.");
  await loadFeed();
}
async function savePostFeedback(post, action) {
  if (!currentUser || currentUser.id === post.user_id) return;
  const { error } = await supabase.from("home_feed_feedback").upsert({
    user_id: currentUser.id, post_id: post.id, action
  }, { onConflict: "user_id,post_id" });
  if (error) { status("Your feed preference could not be saved. Apply the pending Home Feed migration first.", true); return; }
  status(action === "interested" ? "We'll show you more like this." :
    action === "not_interested" ? "We'll reduce similar recommendations." : "Post hidden from your feed.");
  await loadFeed();
}
async function reportPost(post) {
  if (!currentUser || currentUser.id === post.user_id) return;
  const reason = window.prompt("Report reason: spam, harassment, hate, misinformation, other", "spam");
  if (reason === null) return;
  const normalized = reason.trim().toLowerCase();
  if (!["spam", "harassment", "hate", "misinformation", "other"].includes(normalized)) {
    status("Choose spam, harassment, hate, misinformation, or other.", true);
    return;
  }
  const details = window.prompt("Optional details (up to 1,000 characters)", "") || "";
  if (details.length > 1000) { status("Report details are limited to 1,000 characters.", true); return; }
  const { error } = await supabase.from("home_feed_reports").insert({
    post_id: post.id, reporter_id: currentUser.id, reason: normalized, details: details.trim()
  });
  if (error) {
    status(error.code === "23505" ? "You have already reported this post." : "Report could not be submitted.", true);
    return;
  }
  status("Report submitted for review.");
}

async function deletePost(post) {
  if (!currentUser || currentUser.id !== post.user_id) return;
  if (!window.confirm("Delete this post?")) return;
  const { error } = await supabase.from("home_feed_posts").delete().eq("id", post.id);
  if (error) {
    status("Post could not be deleted.", true);
    return;
  }
  if (post.image_path) {
    await supabase.storage.from("home-feed").remove([post.image_path]);
  }
  await loadFeed();
}
async function publishPost(event) {
  event.preventDefault();
  if (!currentUser || busy) {
    status("Sign in to publish a post.", true);
    return;
  }
  const body = $("postText").value.trim();
  let file;
  try {
    file = selectedImage();
  } catch (error) {
    status(error.message, true);
    return;
  }
  if (!body && !file) {
    status("Write something or add one photo before posting.", true);
    return;
  }
  busy = true;
  const submit = $("postComposer").querySelector('button[type="submit"]');
  submit.disabled = true;
  status(file ? "Uploading your photo securely…" : "Publishing your post…");
  let imagePath = null;
  if (file) {
    const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
    imagePath = currentUser.id + "/" + crypto.randomUUID() + "." + extension;
    const { error: uploadError } = await supabase.storage.from("home-feed").upload(imagePath, file, {
      cacheControl: "3600", contentType: file.type, upsert: false
    });
    if (uploadError) {
      busy = false;
      submit.disabled = false;
      status("Photo upload failed. Confirm that the Home Feed migration is active.", true);
      return;
    }
  }
  const { error } = await supabase.from("home_feed_posts").insert({
    user_id: currentUser.id, body, image_path: imagePath,
    audience: $("postAudience").value
  });
  if (error) {
    if (imagePath) await supabase.storage.from("home-feed").remove([imagePath]);
    busy = false;
    submit.disabled = false;
    status("Post could not be saved. Confirm the database migration and try again.", true);
    return;
  }
  $("postText").value = "";
  $("postAudience").value = "public";
  $("postPhoto").value = "";
  $("photoPreview").replaceChildren();
  $("photoPreview").hidden = true;
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = null;
  busy = false;
  submit.disabled = false;
  status("Your post is now published.");
  await loadFeed();
}
async function init() {
  const signOutButton = $("homeSignOutButton");
  if (signOutButton) {
    signOutButton.addEventListener("click", async () => {
      if (!supabase) { status("Account service is unavailable. Refresh and try again.", true); return; }
      signOutButton.disabled = true;
      signOutButton.textContent = "Signing out…";
      const { error } = await supabase.auth.signOut();
      if (error) {
        signOutButton.disabled = false;
        signOutButton.textContent = "Sign out";
        status("Could not sign out. Please try again.", true);
        return;
      }
      location.replace("account/auth.html");
    });
  }
  if (!supabase) {
    setComposerEnabled(false);
    status("NEXTGEN Supabase configuration is missing.", true);
    await loadFeed();
    return;
  }
  const { data } = await supabase.auth.getUser();
  currentUser = data?.user || null;
  subscribeToFeed();
  setComposerEnabled(Boolean(currentUser));
  $("postPhoto").addEventListener("change", renderPreview);
  $("postComposer").addEventListener("submit", publishPost);
  $("loadMorePosts").addEventListener("click", () => loadFeed({ append: true }));
  document.querySelectorAll("[data-feed-mode]").forEach((tab) => {
    tab.addEventListener("click", () => {
      const nextMode = tab.dataset.feedMode;
      if (!["for_you", "latest"].includes(nextMode) || nextMode === feedMode) return;
      feedMode = nextMode;
      document.querySelectorAll("[data-feed-mode]").forEach((item) => {
        const active = item === tab;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
      });
      loadFeed();
    });
  });
  supabase.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;
    setComposerEnabled(Boolean(currentUser));
    loadFeed();
  });
  await loadFeed();
}
init().catch((error) => {
  console.error("Home Feed initialization failed", error);
  status("Home Feed could not be initialized.", true);
});
