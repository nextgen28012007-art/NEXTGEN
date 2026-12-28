import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

const pages = [
  ["/admin/security/", "Security Overview"],
  ["/admin/security/database.html", "Database Health"],
  ["/admin/security/access.html", "Access Control"],
  ["/admin/security/audit.html", "Audit Logs"]
];

test("Owner Security Center has separate responsive pages and navigation", async ({ page }) => {
  for (const [route, heading] of pages) {
    const response = await page.goto(route);
    expect(response).not.toBeNull();
    expect(response!.status()).toBeLessThan(400);
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    for (const label of ["Overview", "Database", "Access Control", "Audit Logs"]) {
      await expect(page.locator(".security-nav").getByRole("link", { name: label })).toBeAttached();
    }
    await expect(page.getByRole("link", { name: "Role Management" })).toBeAttached();
    await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  }
});

test("Owner dashboard and role management source include Security Center navigation", async () => {
  const dashboard = readFileSync("admin/admin.js", "utf8");
  const roles = readFileSync("admin/roles.js", "utf8");
  expect(dashboard).toContain('href="security/"');
  expect(roles).toContain('href="security/"');
});

test("Owner diagnostics migration enforces MFA-gated private snapshot and least privilege", async () => {
  const migration = readFileSync(
    "supabase/migrations/20261228180000_owner_security_snapshot.sql",
    "utf8"
  );
  expect(migration).toContain("private.owner_security_snapshot()");
  expect(migration).toContain("private.is_active_owner()");
  expect(migration).toContain("using errcode = '42501'");
  expect(migration).toContain("security definer");
  expect(migration).toContain("set search_path = ''");
  expect(migration).toContain("security invoker");
  expect(migration).toContain("revoke all on function private.owner_security_snapshot() from public, anon, authenticated");
  expect(migration).toContain("grant execute on function private.owner_security_snapshot() to authenticated");
  expect(migration).toContain("revoke all on function public.owner_security_snapshot() from public, anon");
  expect(migration).toContain("grant execute on function public.owner_security_snapshot() to authenticated");
  expect(migration).toContain("public_rls_disabled");
  expect(migration).toContain("private_client_grants");
  expect(migration).toContain("public_security_definer_functions");
  expect(migration).toContain("recent_events");
  expect(migration).toContain("public.search_direct_message_users(p_query text)");
  expect(migration).toContain("pref.profile_discoverable is true");
  expect(migration).toContain("revoke all on function public.search_direct_message_users(text) from public, anon");
  expect(migration).not.toMatch(/grant\s+.*\s+to\s+anon/i);
  expect(migration).not.toMatch(/service[_-]?role/i);
});

test("Profile discoverability preference is explained to members", async () => {
  const privacyPage = readFileSync("account/privacy.html", "utf8");
  expect(privacyPage).toContain("signed-in members can find your display name and username in Messaging user search");
  expect(privacyPage).toContain("Your email and phone are never shown");
});

test("Owner Security Center browser code does not expose privileged Supabase keys", async () => {
  const source = readFileSync("admin/security/security.js", "utf8");
  expect(source).not.toMatch(/service[_-]?role|sb_secret_/i);
  expect(source).toContain('sb.rpc("owner_security_snapshot")');
  expect(source).toContain("onAuthStateChange");
});

test("User-generated feed and message content is rendered as text, not parsed as HTML", async () => {
  const community = readFileSync("community/community.js", "utf8");
  const homeFeed = readFileSync("assets/js/home-feed.js", "utf8");
  const messaging = readFileSync("messaging/messaging.js", "utf8");
  const moderation = readFileSync("admin/community-moderation.js", "utf8");

  expect(community).toContain("n.textContent=text");
  expect(community).toContain("document.createTextNode(c.body)");
  expect(homeFeed).toContain("el.textContent = text");
  expect(homeFeed).toContain('make("p", "ng-post-body", post.body)');
  expect(messaging).toContain("el.textContent = text");
  expect(messaging).toContain('node("span", "", message.body)');
  expect(moderation).toContain("const esc=v=>String(v??\"\").replace(");
  for (const entity of ["&amp;", "&lt;", "&gt;", "&quot;", "&#39;"]) {
    expect(moderation).toContain(entity);
  }
  expect(moderation).toContain("esc(r.post?.body");
});


test("Restored sessions are verified with Supabase Auth before automatic navigation", async () => {
  const auth = readFileSync("account/auth.js", "utf8");
  expect(auth).toContain('flowType: "pkce"');
  expect(auth).toContain("persistSession: true");
  expect(auth).toContain("autoRefreshToken: true");
  expect(auth).toContain('auth.getSession()');
  expect(auth).toContain('auth.getUser()');
  expect(auth).toContain("Server-side session validation");
  expect(auth).toContain("getAuthenticatorAssuranceLevel()");
  expect(auth).toContain("auth.mfa.challenge(");
  expect(auth).toContain("auth.mfa.verify(");
});

test("Cloudflare Pages baseline headers and CSP remain report-only pending compatibility review", async () => {
  const headers = readFileSync("_headers", "utf8");
  expect(headers).toContain("X-Content-Type-Options: nosniff");
  expect(headers).toContain("X-Frame-Options: SAMEORIGIN");
  expect(headers).toContain("Referrer-Policy: strict-origin-when-cross-origin");
  expect(headers).toContain("Strict-Transport-Security:");
  expect(headers).toContain("Content-Security-Policy-Report-Only:");
  expect(headers).not.toMatch(/^\\s*Content-Security-Policy:/m);
});
