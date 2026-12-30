import { test, expect } from "@playwright/test";

test.describe("Fresh NEXTGEN User Panel", () => {
  test("home route contains the architecture shell without staff panels", async ({ request }) => {
    const response = await request.get("/user-panel/");
    expect(response.status()).toBeLessThan(400);
    const html = await response.text();
    expect(html).toContain('aria-label="Main navigation"');
    expect(html).toContain("<h1>Home</h1>");
    expect(html).toContain("Create a post");
    expect(html).toContain('href="./friends/"');
    expect(html).toContain('href="./profile/"');
    expect(html).toContain('href="./features/"');
    expect(html).toContain('href="./more/"');
    expect(html).not.toMatch(/Admin Panel|Owner Panel|Super Admin/);
  });

  test("auth route provides sign-in and registration controls", async ({ page }) => {
    const response = await page.goto("/user-panel/auth.html");
    expect(response).not.toBeNull();
    expect(response!.status()).toBeLessThan(400);
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    await expect(page.locator("#login-form").getByRole("button", { name: "Sign in" })).toBeVisible();
    await page.locator("#show-register").click();
    await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
    await expect(page.getByLabel("Display name")).toBeVisible();
  });

  test("profile, friends, messaging and notifications routes are real pages", async ({ request }) => {
    for (const route of ["profile/", "friends/", "messaging/", "notifications/"]) {
      const response = await request.get("/user-panel/" + route);
      expect(response.status(), route).toBeLessThan(400);
      const html = await response.text();
      expect(html, route).toContain("<!doctype html>");
    }
  });

  test("social pages do not expose staff panel navigation", async ({ request }) => {
    for (const route of ["profile/", "friends/", "messaging/", "notifications/"]) {
      const response = await request.get("/user-panel/" + route);
      const html = await response.text();
      expect(html, route).not.toMatch(/Admin Panel|Owner Panel|Super Admin|Moderator Panel/);
    }
  });
  test("Privacy, Business and Community routes expose their active workspace shells", async ({ request }) => {
    const checks = [
      { route: "privacy/", heading: "<h1>Privacy</h1>", script: "../account/account-page.js" },
      { route: "business/workspace/", heading: 'id="workspace-title"', script: "./workspace.js" },
      { route: "community/workspace/", heading: 'id="community-title"', script: "./workspace.js" },
    ];
    for (const item of checks) {
      const response = await request.get("/user-panel/" + item.route);
      expect(response.status(), item.route).toBeLessThan(400);
      const html = await response.text();
      expect(html, item.route).toContain(item.heading);
      expect(html, item.route).toContain(item.script);
    }
  });

  test("Community workspace uses the paginated implementation, not the legacy script", async ({ request }) => {
    const response = await request.get("/user-panel/community/workspace/workspace.js");
    expect(response.status()).toBeLessThan(400);
    const script = await response.text();
    expect(script).toContain("const pageSize=25");
    expect(script).toContain("data-report-form");
    expect(script).toContain("data-edit-form");
    expect(script).toContain("community_reports");
  });

  test("Business workspace includes product, customer and report workflows", async ({ request }) => {
    const response = await request.get("/user-panel/business/workspace/workspace.js");
    expect(response.status()).toBeLessThan(400);
    const script = await response.text();
    expect(script).toContain("async function products()");
    expect(script).toContain("async function customers()");
    expect(script).toContain("async function reports()");
    expect(script).toContain("nextgen-business-orders-page-");
    expect(script).toContain("report-pagination");
  });

  test("Privacy page includes account export and account request controls", async ({ request }) => {
    const response = await request.get("/user-panel/privacy/");
    expect(response.status()).toBeLessThan(400);
    const html = await response.text();
    expect(html).toContain('id="privacy-export"');
    expect(html).toContain('id="account-request-form"');
    const scriptResponse = await request.get("/user-panel/account/account-page.js");
    expect(scriptResponse.status()).toBeLessThan(400);
    const script = await scriptResponse.text();
    expect(script).toContain("user_profile_privacy");
    expect(script).toContain("default_post_audience");
    expect(script).toContain("user_account_requests");
  });

  test("Community Groups have a branch migration and membership workflows", async ({ request }) => {
    const migration = await request.get("/supabase/migrations/20261230200000_community_groups.sql");
    expect(migration.status()).toBeLessThan(400);
    const sql = await migration.text();
    expect(sql).toContain("community_groups");
    expect(sql).toContain("community_group_members");
    expect(sql).toContain("community_group_posts");
    const scriptResponse = await request.get("/user-panel/community/workspace/workspace.js");
    const script = await scriptResponse.text();
    expect(script).toContain("async function groups()");
    expect(script).toContain("data-group-join");
    expect(script).toContain("data-group-approve");
    expect(script).toContain("community_group_posts");
  });


  test("Privacy migration and member profile enforce friends-list visibility", async ({ request }) => {
    const migrationResponse = await request.get("/supabase/migrations/20261230120000_profile_completion.sql");
    expect(migrationResponse.status()).toBeLessThan(400);
    const sql = await migrationResponse.text();
    expect(sql).toContain("friends_list_visibility");
    expect(sql).toContain("get_member_friends");
    expect(sql.indexOf("create table if not exists public.user_profile_privacy")).toBeLessThan(
      sql.indexOf("alter table public.user_profile_privacy")
    );
    const accountResponse = await request.get("/user-panel/account/account-page.js");
    const accountScript = await accountResponse.text();
    expect(accountScript).toContain("friends_list_visibility");
    expect(accountScript).toContain("default_post_audience");
    const memberResponse = await request.get("/user-panel/profile/member.js");
    const memberScript = await memberResponse.text();
    expect(memberScript).toContain('db.rpc("get_member_friends"');
    expect(memberScript).toContain("member.can_view_friends");
  });
});
