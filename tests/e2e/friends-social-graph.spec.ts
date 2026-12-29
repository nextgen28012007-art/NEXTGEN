import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test("Friends page exposes separate social graph sections", async ({ page }) => {
  const response = await page.goto("/friends/");
  expect(response).not.toBeNull();
  expect(response!.status()).toBeLessThan(400);
  await expect(page.getByRole("heading", { name: "Friends & Social" })).toBeVisible();
  for (const tab of ["requests", "friends", "followers", "following", "search", "blocked"]) {
    await expect(page.locator('[data-social-tab="' + tab + '"]')).toBeAttached();
  }
  await expect(page.locator("#socialSearch")).toHaveAttribute("minlength", "2");
  await expect(page.locator("#socialSearch")).toHaveAttribute("maxlength", "40");
  await expect(page.locator("#socialRequestsPanel")).toBeAttached();
  await expect(page.locator("#socialListPanel")).toBeAttached();
});

test("Friends page is linked from Home, Profile and Messaging", async ({ page }) => {
  for (const route of ["/", "/profile/", "/messaging/"]) {
    await page.goto(route);
    await expect(page.locator('a[href*="friends/"]').first()).toBeAttached();
  }
});

test("Friend Requests stays inside Friends and shows its live count there", async ({ page }) => {
  await page.goto("/friends/");
  const requestsTab = page.locator('[data-social-tab="requests"]');
  await expect(requestsTab).toHaveAttribute("data-friend-requests-link", "");
  await expect(requestsTab.locator("[data-friend-request-count]")).toBeAttached();
  await expect(page.locator('script[src*="topbar-friend-requests.js"]')).toHaveCount(1);
  for (const route of ["/", "/profile/", "/features/", "/messaging/", "/more/"]) {
    await page.goto(route);
    await expect(page.locator("[data-friend-requests-link]")).toHaveCount(0);
  }
  const navigationScript = readFileSync("assets/js/topbar-friend-requests.js", "utf8");
  expect(navigationScript).toContain('rpc("get_social_counts")');
  expect(navigationScript).toContain('table: "social_friend_requests"');
  expect(navigationScript).toContain('filter: "recipient_id=eq." + nextUserId');
  expect(navigationScript).toContain('data?.[0]?.incoming_requests');
});

test("Friend Requests deep link targets the Requests tab", async ({ page }) => {
  await page.goto("/friends/#requests");
  await expect(page.locator('[data-social-tab="requests"]')).toBeAttached();
  const friendsScript = await page.locator('script[type="module"][src$="friends.js"]').getAttribute("src");
  expect(friendsScript).toBeTruthy();
  const source = readFileSync("friends/friends.js", "utf8");
  expect(source).toContain('requests: "requests"');
});

test("Friends database migration protects relationship ownership and blocks", async () => {
  const migration = readFileSync(
    "supabase/migrations/20261228153000_friends_social_graph.sql",
    "utf8"
  );
  for (const table of ["social_friend_requests", "user_follows", "user_blocks"]) {
    expect(migration).toContain("create table if not exists public." + table);
    expect(migration).toContain("alter table public." + table + " enable row level security");
  }
  expect(migration).toContain("social_friend_requests_active_pair_uidx");
  expect(migration).toContain("social_friend_requests_recipient_respond");
  expect(migration).toContain("user_follows_self_create");
  expect(migration).toMatch(/on public\.user_follows for select to authenticated\s+using \(\s*follower_id = \(select auth\.uid\(\)\)\s+or following_id = \(select auth\.uid\(\)\)\s+\);/);
  expect(migration).not.toMatch(/on public\.user_follows for select to authenticated\s+using \(true\)/);
  expect(migration).toContain("user_blocks_owner_create");
  expect(migration).toContain("cleanup_social_edges_on_block");
  expect(migration).toContain("prevent_blocked_social_edge");
  expect(migration).toContain("user_block_cooldowns");
  expect(migration).toContain("record_user_unblock_cooldown");
  expect(migration).toContain("enforce_user_block_cooldown");
  expect(migration).toContain("interval '16 hours'");
  expect(migration).toContain("BLOCK_COOLDOWN_ACTIVE");
  expect(migration).toContain("search_social_users");
  expect(migration).toContain("list_social_people");
  expect(migration).toContain("list_social_requests");
  expect(migration).toContain("get_social_counts");
  expect(migration).toContain("revoke all on function public.search_social_users(text) from public, anon");
  expect(migration).toContain("grant execute on function public.search_social_users(text) to authenticated");
  expect(migration).not.toMatch(/returns table[^;]*(email|phone_number)/is);
});
