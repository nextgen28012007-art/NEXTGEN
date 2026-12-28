import { test, expect } from "@playwright/test";

const accountA = {
  email: process.env.NEXTGEN_E2E_USER_A_EMAIL,
  password: process.env.NEXTGEN_E2E_USER_A_PASSWORD
};
const accountB = {
  email: process.env.NEXTGEN_E2E_USER_B_EMAIL,
  password: process.env.NEXTGEN_E2E_USER_B_PASSWORD
};
const accountC = {
  email: process.env.NEXTGEN_E2E_USER_C_EMAIL,
  password: process.env.NEXTGEN_E2E_USER_C_PASSWORD
};

async function signInThroughSupabase(page, credentials) {
  return page.evaluate(async ({ email, password }) => {
    const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
    const config = window.NEXTGEN_SUPABASE_CONFIG || {};
    if (!config.url || !config.publishableKey) {
      throw new Error("NEXTGEN Supabase browser configuration is unavailable.");
    }
    const client = createClient(config.url, config.publishableKey);
    const signedIn = await client.auth.signInWithPassword({ email, password });
    if (signedIn.error) throw new Error("Test account sign-in failed: " + signedIn.error.message);
    const assurance = await client.auth.mfa.getAuthenticatorAssuranceLevel();
    if (assurance.error) throw assurance.error;
    if (assurance.data?.nextLevel === "aal2" && assurance.data?.currentLevel !== "aal2") {
      return { mfaRequired: true };
    }
    const current = await client.auth.getUser();
    if (current.error || !current.data?.user) throw current.error || new Error("No authenticated user returned.");
    window.__nextgenE2EClient = client;
    return { userId: current.data.user.id };
  }, credentials);
}

async function attachTestClient(page) {
  await page.evaluate(async () => {
    const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
    const config = window.NEXTGEN_SUPABASE_CONFIG || {};
    const client = createClient(config.url, config.publishableKey);
    const current = await client.auth.getUser();
    if (current.error || !current.data?.user) throw current.error || new Error("Test session was not restored.");
    window.__nextgenE2EClient = client;
  });
}

async function openConversation(page, displayName) {
  await page.goto("/messaging/");
  await attachTestClient(page);
  const conversation = page.getByRole("button", { name: new RegExp(displayName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) });
  await expect(conversation).toBeVisible();
  await conversation.click();
  await expect(page.locator("#thread-view")).toBeVisible();
  await expect(page.locator("#thread-view")).toHaveAttribute("data-realtime", "connected", { timeout: 15000 });
}

test("two separate accounts exchange private messages in realtime", async ({ browser }) => {
  test.skip(
    !accountA.email || !accountA.password || !accountB.email || !accountB.password,
    "Set NEXTGEN_E2E_USER_A_EMAIL/PASSWORD and NEXTGEN_E2E_USER_B_EMAIL/PASSWORD to run the two-account live test."
  );

  const contextA = await browser.newContext();
  const contextB = await browser.newContext();
  let contextC;
  try {
    const pageA = await contextA.newPage();
    const pageB = await contextB.newPage();
    await pageA.goto("/account/auth.html");
    await pageB.goto("/account/auth.html");
    const [signedA, signedB] = await Promise.all([
      signInThroughSupabase(pageA, accountA),
      signInThroughSupabase(pageB, accountB)
    ]);
    test.skip(
      signedA.mfaRequired || signedB.mfaRequired,
      "A test account requires an additional TOTP step; configure a dedicated test-account MFA flow before running this test."
    );
    expect(signedA.userId).not.toBe(signedB.userId);

    const conversationId = await pageA.evaluate(async (targetUserId) => {
      const result = await window.__nextgenE2EClient.rpc("create_direct_conversation", {
        p_target_user_id: targetUserId
      });
      if (result.error) throw result.error;
      return result.data;
    }, signedB.userId);

    const [aConversations, bConversations] = await Promise.all([
      pageA.evaluate(async () => {
        const result = await window.__nextgenE2EClient.rpc("list_direct_conversations");
        if (result.error) throw result.error;
        return result.data;
      }),
      pageB.evaluate(async () => {
        const result = await window.__nextgenE2EClient.rpc("list_direct_conversations");
        if (result.error) throw result.error;
        return result.data;
      })
    ]);
    const fromA = aConversations.find((item) => item.conversation_id === conversationId);
    const fromB = bConversations.find((item) => item.conversation_id === conversationId);
    expect(fromA).toBeTruthy();
    expect(fromB).toBeTruthy();

    await Promise.all([
      openConversation(pageA, fromA.display_name),
      openConversation(pageB, fromB.display_name)
    ]);

    const messageA = "Realtime check A " + Date.now();
    const messageB = "Realtime check B " + Date.now();
    const inserted = await pageA.evaluate(async ({ conversationId, body }) => {
      const result = await window.__nextgenE2EClient.from("direct_messages")
        .insert({ conversation_id: conversationId, body })
        .select("id")
        .single();
      if (result.error) throw result.error;
      return result.data;
    }, { conversationId, body: messageA });
    expect(inserted.id).toBeTruthy();
    await expect(pageB.locator("#messages")).toContainText(messageA, { timeout: 15000 });

    await pageB.locator("#message-input").fill(messageB);
    await pageB.locator("#send-button").click();
    await expect(pageA.locator("#messages")).toContainText(messageB, { timeout: 15000 });

    const [readA, readB] = await Promise.all([
      pageA.evaluate(async (id) => window.__nextgenE2EClient.from("direct_messages")
        .select("id").eq("conversation_id", id), conversationId),
      pageB.evaluate(async (id) => window.__nextgenE2EClient.from("direct_messages")
        .select("id").eq("conversation_id", id), conversationId)
    ]);
    expect(readA.error).toBeFalsy();
    expect(readB.error).toBeFalsy();
    expect(readA.data.length).toBeGreaterThanOrEqual(2);
    expect(readB.data.length).toBeGreaterThanOrEqual(2);

    // Verify public Home Feed changes reach the second signed-in browser in realtime.
    await Promise.all([pageA.goto("/"), pageB.goto("/")]);
    await Promise.all([attachTestClient(pageA), attachTestClient(pageB)]);
    await expect(pageA.locator("#postText")).toBeEnabled({ timeout: 15000 });
    await Promise.all([
      expect(pageA.locator("#feedList")).toHaveAttribute("data-realtime", "connected", { timeout: 15000 }),
      expect(pageB.locator("#feedList")).toHaveAttribute("data-realtime", "connected", { timeout: 15000 })
    ]);

    const postBody = "Realtime feed check " + Date.now();
    await pageA.locator("#postText").fill(postBody);
    await pageA.locator('#postComposer button[type="submit"]').click();
    await expect(pageA.locator("#composerNotice")).toHaveText("Your post is now published.", { timeout: 15000 });
    const postId = await pageA.evaluate(async (body) => {
      const result = await window.__nextgenE2EClient.from("home_feed_posts")
        .select("id").eq("body", body).order("created_at", { ascending: false }).limit(1).single();
      if (result.error) throw result.error;
      return result.data.id;
    }, postBody);
    const postA = pageA.locator("#post-" + postId);
    const postB = pageB.locator("#post-" + postId);
    await expect(postB).toBeVisible({ timeout: 15000 });

    const likeOnB = postB.getByRole("button", { name: /♡ Like/ });
    await expect(likeOnB).toBeEnabled();
    await likeOnB.click();
    await expect(postA.getByRole("button", { name: /♡ Like · 1/ })).toBeVisible({ timeout: 15000 });

    const commentBody = "Realtime comment check " + Date.now();
    await postB.getByRole("button", { name: /Comment/ }).click();
    await postB.locator(".ng-comment-input").fill(commentBody);
    await postB.locator(".ng-comment-submit").click();
    await expect(postA).toContainText(commentBody, { timeout: 15000 });

    if (accountC.email && accountC.password) {
      contextC = await browser.newContext();
      const pageC = await contextC.newPage();
      await pageC.goto("/account/auth.html");
      const signedC = await signInThroughSupabase(pageC, accountC);
      test.skip(signedC.mfaRequired, "The optional isolation account requires an additional TOTP step.");
      const outsiderRead = await pageC.evaluate(async (id) =>
        window.__nextgenE2EClient.from("direct_messages").select("id").eq("conversation_id", id), conversationId);
      expect(outsiderRead.error).toBeFalsy();
      expect(outsiderRead.data).toHaveLength(0);
      const outsiderWrite = await pageC.evaluate(async (id) =>
        window.__nextgenE2EClient.from("direct_messages")
          .insert({ conversation_id: id, body: "Unauthorized isolation probe" }), conversationId);
      expect(outsiderWrite.error).toBeTruthy();
    }
  } finally {
    await contextA.close();
    await contextB.close();
    if (contextC) await contextC.close();
  }
});
