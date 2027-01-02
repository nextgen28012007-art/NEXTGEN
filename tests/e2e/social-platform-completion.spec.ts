import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test("Android shell includes the branded splash, safe image picker and top navigation", async () => {
  const activity = readFileSync("user-android/app/src/main/java/com/nextgen/user/MainActivity.java", "utf8");
  const splash = readFileSync("user-android/splash.html", "utf8");
  const workflow = readFileSync(".github/workflows/build-user-apk.yml", "utf8");
  expect(activity).toContain('loadUrl("https://appassets.androidplatform.net/splash.html")');
  expect(activity).toContain('loadUrl("https://appassets.androidplatform.net/index.html")');
  expect(activity).toContain("onShowFileChooser");
  expect(activity).toContain("FileChooserParams.parseResult");
  expect(activity).toContain("settings.setAllowFileAccess(false)");
  expect(activity).toContain(".ng-mobile-nav{position:fixed!important;top:58px!important");
  expect(activity).toContain("#feedList .ng-feed-loading");
  expect(splash).toContain('src="assets/brand/nextgen-logo.svg"');
  expect(splash).toContain("@keyframes spin");
  expect(workflow).toContain("cp user-android/splash.html");
  expect(workflow).toContain("Refusing to bundle a privileged or secret credential.");
  expect(workflow).toContain("assets/js/nextgen-config.js");
});

test("Home Feed exposes Public, Friends and Only Me audience choices", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#postAudience")).toBeAttached();
  await expect(page.locator("#postAudience option")).toHaveCount(3);
  await expect(page.locator("#postAudience option[value='public']")).toHaveText("Public");
  await expect(page.locator("#postAudience option[value='friends']")).toHaveText("Friends");
  await expect(page.locator("#postAudience option[value='only_me']")).toHaveText("Only Me");
  await expect(page.getByRole("heading", { name: "Home Feed" })).toBeVisible();
  await expect(page.locator("#loadMorePosts")).toBeAttached();
  const feedScript = readFileSync("assets/js/home-feed.js", "utf8");
  expect(feedScript).toContain(".range(feedOffset, feedOffset + 29)");
  expect(feedScript).toContain('loadFeed({ append: true })');
});

test("Social privacy migration enforces audience visibility and private media", async () => {
  const sql = readFileSync("supabase/migrations/20261228190000_social_platform_completion.sql", "utf8");
  expect(sql).toContain("add column if not exists audience text not null default 'public'");
  expect(sql).toContain("('public','friends','only_me')");
  expect(sql).toContain("private.can_view_home_feed_post");
  expect(sql).toContain("private.has_social_block");
  expect(sql).toContain("home_feed_posts_audience_read");
  expect(sql).toContain("set public = false");
  expect(sql).toContain("home_feed_images_visible_post_read");
  expect(sql).toContain("create policy home_feed_posts_owner_update");
  expect(sql).toContain("interests_lifestyle");
  expect(sql).toContain("personal_background");
  expect(sql).toContain("private.can_access_direct_conversation");
});

test("Messaging read state and blocked-user safeguards are database-enforced", async () => {
  const sql = readFileSync("supabase/migrations/20261228193000_messaging_unread_and_block_aware_search.sql", "utf8");
  expect(sql).toContain("direct_conversation_reads");
  expect(sql).toContain("unread_count bigint");
  expect(sql).toContain("private.has_social_block(auth.uid(), p.id)");
  expect(sql).toContain("direct_message_social_notification");
});

test("Profile keeps Personal Details separate and places Bio below personal sections", async ({ page }) => {
  await page.goto("/profile/");
  await expect(page.getByRole("link", { name: /Personal Details/ })).toBeVisible();
  const html = readFileSync("profile/index.html", "utf8");
  expect(html.indexOf("Interests &amp; Lifestyle")).toBeLessThan(html.indexOf("Personal Background"));
  expect(html.indexOf("Personal Background")).toBeLessThan(html.indexOf(">Bio<"));
  expect(html).not.toContain('id="profileDisplayName"');
  expect(html).not.toContain('id="profileUsername"');
  expect(html).toContain('id="profileInterests"');
  expect(html).toContain('id="profileBackground"');
  expect(html).toContain('id="profileBio"');
});

test("Notifications provide unread navigation count and mark-all-read control", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-notification-link]")).toBeAttached();
  await expect(page.locator("[data-notification-count]")).toBeAttached();
  const notificationsHtml = readFileSync("account/notifications.html", "utf8");
  expect(notificationsHtml).toContain('id="mark-all-read"');
  const notificationPageScript = readFileSync("account/notifications.js", "utf8");
  expect(notificationPageScript).toContain('mark-all-read');
  const script = readFileSync("assets/js/topbar-notifications.js", "utf8");
  expect(script).toContain('table:"user_notifications"');
  expect(script).toContain('is("read_at",null)');
});

test("Messaging UI shows unread counts and updates the last-read marker", async ({ page }) => {
  await page.goto("/messaging/");
  const script = readFileSync("messaging/messaging.js", "utf8");
  expect(script).toContain('direct_conversation_reads").upsert');
  expect(script).toContain('item.unread_count');
  expect(script).toContain('direct-message-inbox-');
});

test("Exposed RPCs use invoker wrappers and keep privileged implementations private", async () => {
  const sql = readFileSync("supabase/migrations/20261228194500_move_social_rpc_implementations_private.sql", "utf8");
  for (const fn of ["search_social_users", "list_social_people", "list_social_requests", "get_social_counts", "create_direct_conversation", "list_direct_conversations", "search_direct_message_users"]) {
    expect(sql).toContain("create or replace function public." + fn);
    expect(sql).toContain("security invoker");
    expect(sql).toContain("private." + fn + "_impl");
  }
  expect(sql).toContain("grant usage on schema private to authenticated");
  expect(sql).toContain("unread_count bigint");
  expect(sql).toContain("left join public.direct_conversation_reads read_state");
});

test("Home Feed supports post reactions, threaded replies and owner comment controls", async () => {
  const js = readFileSync("assets/js/home-feed.js", "utf8");
  const reactions = readFileSync("supabase/migrations/20261228200000_home_feed_reactions.sql", "utf8");
  const replies = readFileSync("supabase/migrations/20261228195000_home_feed_replies.sql", "utf8");
  expect(js).toContain("ng-reaction-select");
  expect(js).toContain("parent_comment_id");
  expect(js).toContain("Edit your comment");
  expect(js).toContain("Delete this comment and its replies");
  expect(reactions).toContain("'celebrate'");
  expect(reactions).toContain("'insightful'");
  expect(replies).toContain("home_feed_comments_parent_created_idx");
  expect(replies).toContain("'New reply'");
});

test("Friends migration uses valid PL/pgSQL dollar-quote delimiters", async () => {
  const sql = readFileSync("supabase/migrations/20261228153000_friends_social_graph.sql", "utf8");
  expect(sql).toContain("as $");
  expect(sql).not.toMatch(/as \$(?!\$)/);
});

test("Database policy suite covers audience visibility, blocks and the 16-hour cooldown", async () => {
  const sql = readFileSync("supabase/tests/social_platform_rls_test.sql", "utf8");
  expect(sql).toContain("a friend sees public and friends-only posts");
  expect(sql).toContain("a stranger sees only public posts");
  expect(sql).toContain("a block prevents creating a direct conversation");
  expect(sql).toContain("cannot be re-blocked before 16 hours");
  expect(sql).toContain("can be blocked again after 16 hours");
});

test("Profile loads only the signed-in user's posts and private photos", async ({ page }) => {
  await page.goto("/profile/");
  await expect(page.locator("#profilePosts")).toBeAttached();
  await expect(page.locator("#profilePhotos")).toBeAttached();
  const script = readFileSync("profile/profile.js", "utf8");
  expect(script).toContain('.from("home_feed_posts")');
  expect(script).toContain('.eq("user_id", userId)');
  expect(script).toContain('client.storage.from("home-feed")');
  expect(script).toContain(".createSignedUrl(post.image_path, 3600)");
});
