import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const supabase = cfg.url && cfg.publishableKey ? createClient(cfg.url, cfg.publishableKey) : null;
const root = document.getElementById("savedPostsList");
const status = document.getElementById("savedPostsStatus");
const node = (tag, cls, text) => { const el = document.createElement(tag); if (cls) el.className = cls; if (text !== undefined) el.textContent = text; return el; };
function say(text, error = false) { status.textContent = text; status.dataset.state = error ? "error" : "ok"; }
async function load() {
  if (!supabase) { say("Account service is unavailable.", true); return; }
  const { data: auth } = await supabase.auth.getUser();
  const user = auth?.user;
  if (!user) { location.replace("../account/auth.html"); return; }
  const { data: saved, error } = await supabase.from("home_feed_saved_posts")
    .select("post_id,created_at").eq("user_id", user.id)
    .order("created_at", { ascending: false }).limit(100);
  if (error) { root.replaceChildren(node("p", "ng-feed-error", "Saved Posts are unavailable. Apply the approved Saved Posts migration.")); return; }
  if (!saved?.length) { root.replaceChildren(node("p", "ng-empty-feed", "You have not saved any posts yet.")); return; }
  const ids = saved.map((item) => item.post_id);
  const { data: posts, error: postError } = await supabase.from("home_feed_posts")
    .select("id,user_id,author_label,body,image_path,audience,created_at").in("id", ids);
  if (postError) { say("Saved posts could not be loaded.", true); return; }
  const byId = new Map((posts || []).map((post) => [post.id, post]));
  root.replaceChildren();
  for (const item of saved) {
    const post = byId.get(item.post_id);
    if (!post) continue;
    const card = node("article", "ng-post");
    card.append(node("strong", "", post.author_label || "NEXTGEN Member"));
    card.append(node("time", "ng-post-time", new Date(post.created_at).toLocaleString()));
    if (post.body) card.append(node("p", "ng-post-body", post.body));
    if (post.image_path) {
      const { data: signed } = await supabase.storage.from("home-feed").createSignedUrl(post.image_path, 900);
      if (signed?.signedUrl) { const image = node("img", "ng-post-image"); image.src = signed.signedUrl; image.alt = "Saved post photo"; card.append(image); }
    }
    const actions = node("div", "ng-post-actions");
    const open = node("a", "ng-post-action", "Open post");
    open.href = "../index.html?post=" + encodeURIComponent(post.id) + "#post-" + encodeURIComponent(post.id);
    open.style.textDecoration = "none";
    const remove = node("button", "ng-post-action", "Remove from Saved");
    remove.type = "button";
    remove.addEventListener("click", async () => {
      remove.disabled = true;
      const result = await supabase.from("home_feed_saved_posts").delete()
        .eq("user_id", user.id).eq("post_id", post.id);
      if (result.error) { remove.disabled = false; say("Saved post could not be removed.", true); return; }
      card.remove();
      if (!root.querySelector(".ng-post")) root.replaceChildren(node("p", "ng-empty-feed", "You have not saved any posts yet."));
    });
    actions.append(open, remove); card.append(actions); root.append(card);
  }
}
load().catch(() => say("Saved Posts could not be loaded.", true));
