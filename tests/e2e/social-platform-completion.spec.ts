import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test("Home Feed exposes Public, Friends and Only Me audience choices", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#postAudience")).toBeAttached();
  await expect(page.locator("#postAudience option")).toHaveCount(3);
  await expect(page.locator("#postAudience option[value='public']")).toHaveText("Public");
  await expect(page.locator("#postAudience option[value='friends']")).toHaveText("Friends");
  await expect(page.locator("#postAudience option[value='only_me']")).toHaveText("Only Me");
  await expect(page.getByRole("heading", { name: "Home Feed" })).toBeVisible();
  await expect(page.locator("#loadMorePosts")).toBeAttached();
  await expect(page.locator('[data-feed-mode="for_you"]')).toHaveText("For You");
  await expect(page.locator('[data-feed-mode="latest"]')).toHaveText("Latest");
  const feedScript = readFileSync("assets/js/home-feed.js", "utf8");
  expect(feedScript).toContain("feedQuery.limit(60)");
  expect(feedScript).toContain("feedQuery.or(");
  expect(feedScript).toContain("feedCursor = { created_at: lastPost.created_at, id: lastPost.id }");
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
  for (const route of ["/", "/profile/", "/friends/", "/messaging/", "/features/", "/more/"]) {
    await page.goto(route);
    await expect(page.locator("[data-notification-link]")).toHaveCount(1);
    await expect(page.locator("[data-notification-count]")).toBeAttached();
    await expect(page.locator("[data-notification-link]")).toHaveAttribute("href", /account\/notifications\.html$/);
  }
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


test("Home Feed provides per-post actions and persistent personalization/report safeguards", async () => {
  const js = readFileSync("assets/js/home-feed.js", "utf8");
  const migration = readFileSync("supabase/migrations/20261229130000_home_feed_feedback_and_reports.sql", "utf8");
  const html = readFileSync("index.html", "utf8");
  expect(html).toContain('data-feed-mode="for_you"');
  expect(html).toContain('data-feed-mode="latest"');
  expect(js).toContain('addMenuAction("Interested"');
  expect(js).toContain('addMenuAction("Not interested"');
  expect(js).toContain('addMenuAction("Hide this post"');
  expect(js).toContain('addMenuAction("Report post"');
  expect(js).toContain('addMenuAction("Change audience"');
  expect(js).toContain('from("home_feed_feedback").upsert');
  expect(js).toContain('from("home_feed_reports").insert');
  expect(migration).toContain("home_feed_feedback_owner_read");
  expect(migration).toContain("home_feed_feedback_owner_insert");
  expect(migration).toContain("home_feed_reports_owner_insert");
  expect(migration).toContain("unique (post_id, reporter_id)");
});


test("Home Stories use dedicated editor/viewer pages and private expiring media", async () => {
  const home = readFileSync("index.html", "utf8");
  const editor = readFileSync("stories/editor.html", "utf8");
  const viewer = readFileSync("stories/viewer.html", "utf8");
  const editorJs = readFileSync("stories/editor.js", "utf8");
  const viewerJs = readFileSync("stories/viewer.js", "utf8");
  const migration = readFileSync("supabase/migrations/20261229133000_home_feed_stories.sql", "utf8");
  expect(home).toContain('id="homeStoriesRail"');
  expect(home).toContain('href="stories/editor.html"');
  expect(editor).toContain('id="storyAudience"');
  expect(editor).toContain('maxlength="500"');
  expect(viewer).toContain('id="storyMedia"');
  expect(viewer).toContain('id="storyClose"');
  expect(viewer).not.toContain('id="storyNext"');
  expect(viewer).not.toContain('id="storyPrevious"');
  expect(editorJs).toContain('from("home-stories").upload');
  expect(editor).toContain("video/mp4,video/webm");
  expect(editorJs).toContain("MAX_VIDEO_SECONDS = 60");
  expect(editorJs).toContain("MAX_VIDEO_BYTES = 25 * 1024 * 1024");
  expect(editorJs).toContain("media_type: mediaType");
  expect(viewerJs).toContain('from("home_feed_story_views").upsert');
  expect(viewerJs).toContain('video.addEventListener("ended", () => move(1)');
  expect(viewerJs).toContain('if (position < 0.36) move(-1)');
  expect(viewerJs).toContain('activeMedia.muted = !activeMedia.muted');
  expect(viewerJs).toContain('video.autoplay = true');
  expect(viewerJs).toContain('function closeViewer()');
  expect(migration).toContain("private.can_view_home_feed_story");
  expect(migration).toContain("expires_at > now()");
  expect(migration).toContain("set public = false");
  expect(migration).toContain("home_stories_visible_read");
  expect(migration).toContain("media_type in ('image','video')");
  expect(migration).toContain("video/mp4");
  expect(migration).toContain("26214400");
});


test("Story editor and viewer routes load as separate responsive pages", async ({ page }) => {
  const editorResponse = await page.goto("/stories/editor.html");
  expect(editorResponse).not.toBeNull();
  expect(editorResponse!.status()).toBeLessThan(400);
  await expect(page.getByRole("heading", { name: "Create a Story" })).toBeVisible();
  await expect(page.locator("#storyForm")).toBeAttached();

  const viewerResponse = await page.goto("/stories/viewer.html");
  expect(viewerResponse).not.toBeNull();
  expect(viewerResponse!.status()).toBeLessThan(400);
  await expect(page.locator("#storyViewerStatus")).toBeVisible();
});


test("Saved Posts has a dedicated page and private bookmark actions", async ({ page }) => {
  const response = await page.goto("/saved/");
  expect(response).not.toBeNull();
  expect(response!.status()).toBeLessThan(400);
  await expect(page.getByRole("heading", { name: "Saved Posts" })).toBeVisible();
  const js = readFileSync("assets/js/home-feed.js", "utf8");
  const savedJs = readFileSync("saved/saved.js", "utf8");
  const migration = readFileSync("supabase/migrations/20261229140000_home_feed_saved_posts.sql", "utf8");
  expect(js).toContain('addMenuAction(savedIds.has(post.id) ? "Remove saved post" : "Save post"');
  expect(savedJs).toContain('from("home_feed_saved_posts")');
  expect(migration).toContain("home_feed_saved_posts_owner_read");
  expect(migration).toContain("home_feed_saved_posts_owner_insert");
});
