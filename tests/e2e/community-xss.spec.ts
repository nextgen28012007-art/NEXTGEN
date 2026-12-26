import { test, expect } from "@playwright/test";

test("community renders user post markup as inert text", async ({ page }) => {
  const payload = '<b>NXG-XSS-CHECK</b><img src=x onerror="window.__xssExecuted=true"><script>window.__xssExecuted=true</script>';
  const publishPayload = '<i>NXG-XSS-PUBLISH-CHECK</i><svg onload="window.__xssExecuted=true"></svg>';
  const seededPosts = [{
    id: "xss-regression-post",
    user_id: "e2e-user",
    author_label: "Regression Test",
    post_type: "discussion",
    body: payload,
    created_at: "2026-12-26T00:00:00.000Z"
  }];

  // Replace only the Supabase browser SDK with a deterministic in-memory test
  // double. This keeps the rendering test independent of credentials, RLS,
  // network availability, and production community data.
  await page.route("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm", route =>
    route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: `
        export function createClient() {
          const posts = ${JSON.stringify(seededPosts)};
          const user = { id: "e2e-user", email: "e2e@example.invalid" };
          return {
            auth: { getUser: async () => ({ data: { user }, error: null }) },
            from(table) {
              const query = {
                select() { return this; },
                eq() { return this; },
                order() { return this; },
                limit() { return this; },
                in() { return this; },
                maybeSingle: async () => ({ data: { display_name: "Regression Test", username: "regression" }, error: null }),
                insert: async value => {
                  if (table === "community_posts") posts.unshift({
                    id: "created-xss-post",
                    user_id: user.id,
                    author_label: value.author_label,
                    post_type: value.post_type,
                    body: value.body,
                    created_at: new Date().toISOString()
                  });
                  return { error: null };
                },
                then(resolve, reject) {
                  const data = table === "community_posts" ? posts : [];
                  return Promise.resolve({ data, error: null }).then(resolve, reject);
                }
              };
              return query;
            }
          };
        }
      `
    })
  );

  await page.goto("/community/");

  const existingPost = page.locator("article.post").filter({ hasText: "NXG-XSS-CHECK" }).first();
  await expect(existingPost.locator("p").first()).toHaveText(payload);
  await expect(existingPost.locator("p b, p img, p script")).toHaveCount(0);

  // Exercise the real composer/publish/render path with a distinct payload.
  await page.locator("#postText").fill(publishPayload);
  await page.locator("#publish").click();
  const createdPost = page.locator("article.post").filter({ hasText: "NXG-XSS-PUBLISH-CHECK" }).first();
  await expect(createdPost.locator("p").first()).toHaveText(publishPayload);
  await expect(createdPost.locator("p i, p svg")).toHaveCount(0);

  expect(await page.evaluate(() => (window as any).__xssExecuted === true)).toBe(false);
});
