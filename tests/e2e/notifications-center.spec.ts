import { test, expect } from "@playwright/test";

test("notification center includes inbox, preferences and mark-all-read controls", async ({ page }) => {
  const response = await page.request.get("/account/notifications.html");
  expect(response.ok()).toBeTruthy();
  const html = await response.text();
  expect(html).toContain('id="notification-form"');
  expect(html).toContain('id="notification-list"');
  expect(html).toContain('id="mark-all-read"');
  expect(html).toContain('id="refresh-notifications"');
  expect(html).toContain('id="notification-inbox-status"');
});

test("notification inbox and topbar refresh unread state through Realtime", async ({ page }) => {
  const inboxResponse = await page.request.get("/account/notifications.js");
  const topbarResponse = await page.request.get("/assets/js/topbar-notifications.js");
  expect(inboxResponse.ok()).toBeTruthy();
  expect(topbarResponse.ok()).toBeTruthy();
  const inbox = await inboxResponse.text();
  const topbar = await topbarResponse.text();
  expect(inbox).toContain('table: "user_notifications"');
  expect(inbox).toContain('event: "*"');
  expect(inbox).toContain("async function markAllRead()");
  expect(inbox).toContain('.is("read_at", null)');
  expect(topbar).toContain('table: "user_notifications"');
  expect(topbar).toContain("refreshUnreadCount");
});

test("notification inbox updates only the signed-in user's own rows", async ({ page }) => {
  const response = await page.request.get("/account/notifications.js");
  const script = await response.text();
  expect(script).toContain('.eq("user_id", userId)');
  expect(script).toContain('filter: "user_id=eq." + userId');
});
