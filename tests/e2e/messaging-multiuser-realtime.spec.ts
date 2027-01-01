import { test, expect } from "@playwright/test";

const accountA = { email: process.env.NEXTGEN_E2E_USER_A_EMAIL, password: process.env.NEXTGEN_E2E_USER_A_PASSWORD };
const accountB = { email: process.env.NEXTGEN_E2E_USER_B_EMAIL, password: process.env.NEXTGEN_E2E_USER_B_PASSWORD };
const accountC = { email: process.env.NEXTGEN_E2E_USER_C_EMAIL, password: process.env.NEXTGEN_E2E_USER_C_PASSWORD };

async function signInThroughSupabase(page, credentials) {
  return page.evaluate(async ({ email, password }) => {
    const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
    const config = window.NEXTGEN_SUPABASE_CONFIG || {};
    if (!config.url || !config.publishableKey) throw new Error("NEXTGEN Supabase browser configuration is unavailable.");
    const client = createClient(config.url, config.publishableKey);
    const signedIn = await client.auth.signInWithPassword({ email, password });
    if (signedIn.error) throw new Error("Test account sign-in failed: " + signedIn.error.message);
    const assurance = await client.auth.mfa.getAuthenticatorAssuranceLevel();
    if (assurance.error) throw assurance.error;
    if (assurance.data?.nextLevel === "aal2" && assurance.data?.currentLevel !== "aal2") return { mfaRequired: true };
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

async function openConversation(page, conversationId) {
  await page.goto("/messaging/");
  await attachTestClient(page);
  const conversation = page.locator("#conversation-list .conversation-item[data-conversation-id=\"" + conversationId + "\"]");
  await expect(conversation).toBeVisible();
  await conversation.click();
  await expect(page.locator("#thread-view")).toBeVisible();
  await expect(page.locator("#thread-view")).toHaveAttribute("data-realtime", "connected", { timeout: 15000 });
}

test("accounts B and C exchange messages in realtime and account A cannot read them", async ({ browser }) => {
  test.skip(!accountC.email || !accountC.password || !accountA.email || !accountA.password,
    "Set NEXTGEN_E2E_USER_B_EMAIL/PASSWORD and NEXTGEN_E2E_USER_C_EMAIL/PASSWORD to run the live two-account test.");

  const contextC = await browser.newContext();
  const contextA = await browser.newContext();
  let contextB;
  try {
    const pageC = await contextC.newPage();
    const pageA = await contextA.newPage();
    await pageC.goto("/account/auth.html");
    await pageA.goto("/account/auth.html");
    const [signedC, signedA] = await Promise.all([
      signInThroughSupabase(pageC, accountC),
      signInThroughSupabase(pageA, accountA)
    ]);
    test.skip(signedC.mfaRequired || signedA.mfaRequired,
      "A test account requires an additional TOTP step; configure the dedicated test-account MFA flow before running this test.");
    expect(signedC.userId).not.toBe(signedA.userId);

    const profileB = await pageA.evaluate(async (userId) => {
      const result = await window.__nextgenE2EClient.from("user_profiles")
        .select("display_name,username").eq("id", userId).single();
      if (result.error) throw result.error;
      return result.data;
    }, signedA.userId);
    const searchTerm = profileB.username || profileB.display_name;
    expect(searchTerm?.length).toBeGreaterThanOrEqual(2);

    // Exercise the actual search and create-conversation UI as Account B.
    await pageC.goto("/messaging/");
    await attachTestClient(pageC);
    await pageC.locator("#user-search").fill(searchTerm);
    const resultButton = pageC.locator(".user-result[data-user-id=\"" + signedA.userId + "\"]");
    await expect(resultButton).toBeVisible({ timeout: 15000 });
    await resultButton.click();

    const aConversations = await pageC.evaluate(async () => {
      const result = await window.__nextgenE2EClient.rpc("list_direct_conversations");
      if (result.error) throw result.error;
      return result.data;
    });
    const fromA = aConversations.find((item) => item.other_user_id === signedA.userId);
    expect(fromA).toBeTruthy();

    const bConversations = await pageA.evaluate(async () => {
      const result = await window.__nextgenE2EClient.rpc("list_direct_conversations");
      if (result.error) throw result.error;
      return result.data;
    });
    const fromB = bConversations.find((item) => item.conversation_id === fromA.conversation_id);
    expect(fromB).toBeTruthy();

    await Promise.all([
      openConversation(pageC, fromA.conversation_id),
      openConversation(pageA, fromB.conversation_id)
    ]);

    const messageA = "<img src=x onerror=alert(1)> Realtime check A " + Date.now();
    const messageB = "Realtime check B " + Date.now();
    await pageC.locator("#message-input").fill(messageA);
    await pageC.locator("#send-button").click();
    await expect(pageA.locator("#messages")).toContainText(messageA, { timeout: 15000 });
    await expect(pageA.locator("#messages img")).toHaveCount(0);

    await pageA.locator("#message-input").fill(messageB);
    await pageA.locator("#send-button").click();
    await expect(pageC.locator("#messages")).toContainText(messageB, { timeout: 15000 });

    const [readA, readB] = await Promise.all([
      pageC.evaluate(async (id) => window.__nextgenE2EClient.from("direct_messages").select("id").eq("conversation_id", id), fromA.conversation_id),
      pageA.evaluate(async (id) => window.__nextgenE2EClient.from("direct_messages").select("id").eq("conversation_id", id), fromA.conversation_id)
    ]);
    expect(readA.error).toBeFalsy();
    expect(readB.error).toBeFalsy();
    expect(readA.data.length).toBeGreaterThanOrEqual(2);
    expect(readB.data.length).toBeGreaterThanOrEqual(2);

    if (accountB.email && accountB.password) {
      contextB = await browser.newContext();
      const pageB = await contextB.newPage();
      await pageB.goto("/account/auth.html");
      const signedB = await signInThroughSupabase(pageB, accountB);
      test.skip(signedB.mfaRequired, "The optional A isolation account requires an additional TOTP step.");
      expect(signedB.userId).not.toBe(signedC.userId);
      expect(signedB.userId).not.toBe(signedA.userId);
      const outsiderRead = await pageB.evaluate(async (id) =>
        window.__nextgenE2EClient.from("direct_messages").select("id").eq("conversation_id", id), fromA.conversation_id);
      expect(outsiderRead.error).toBeFalsy();
      expect(outsiderRead.data).toHaveLength(0);
      const outsiderWrite = await pageB.evaluate(async (id) =>
        window.__nextgenE2EClient.from("direct_messages").insert({ conversation_id: id, body: "Unauthorized isolation probe" }),
      fromA.conversation_id);
      expect(outsiderWrite.error).toBeTruthy();
    }
  } finally {
    await contextC.close();
    await contextA.close();
    if (contextB) await contextB.close();
  }
});
