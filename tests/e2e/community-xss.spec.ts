import { test, expect } from "@playwright/test";

test("community renders user post markup as inert text", async ({ page }) => {
  const payload = '<b>NXG-XSS-CHECK</b><img src=x onerror="window.__xssExecuted=true"><script>window.__xssExecuted=true</script>';
  const marker = "NXG-XSS-CHECK";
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
                  const data = table === "community_posts" ? posts :
                    table === "community_comments" || table === "community_reactions" ? [] : [];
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
  const post = page.locator("article.post").filter({ hasText: marker }).first();
  const body = post.locator("p").first();

  await expect(body).toHaveText(payload);
  await expect(post.locator("p b, p img, p script")).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__xssExecuted === true)).toBe(false);

  // Also verify the normal publish flow does not turn submitted markup into DOM.
  await page.locator("#postText").fill(payload);
  await page.locator("#publish").click();
  const createdPost = page.locator("article.post").filter({ hasText: marker }).last();
  await expect(createdPost.locator("p").first()).toHaveText(payload);
  await expect(createdPost.locator("p b, p img, p script")).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__xssExecuted === true)).toBe(false);
});
