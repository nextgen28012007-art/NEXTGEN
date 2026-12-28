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

async function openConversation(page, displayName) {
  await page.goto("/messaging/");
  await attachTestClient(page);
  const conversation = page.getByRole("button", { name: new RegExp(displayName.replace(/[.*+?^$\{\}()|[\]\\]/g, "\\$&")) });
  await expect(conversation).toBeVisible();
  await conversation.click();
  await expect(page.locator("#thread-view")).toBeVisible();
  await expect(page.locator("#thread-view")).toHaveAttribute("data-realtime", "connected", { timeout: 15000 });
}

test("two separate accounts exchange messages in realtime and outsiders cannot read them", async ({ browser }) => {
  test.skip(!accountA.email || !accountA.password || !accountB.email || !accountB.password,
    "Set NEXTGEN_E2E_USER_A_EMAIL/PASSWORD and NEXTGEN_E2E_USER_B_EMAIL/PASSWORD to run the live two-account test.");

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
    test.skip(signedA.mfaRequired || signedB.mfaRequired,
      "A test account requires an additional TOTP step; configure the dedicated test-account MFA flow before running this test.");
    expect(signedA.userId).not.toBe(signedB.userId);

    const profileB = await pageB.evaluate(async (userId) => {
      const result = await window.__nextgenE2EClient.from("user_profiles")
        .select("display_name,username").eq("id", userId).single();
      if (result.error) throw result.error;
      return result.data;
    }, signedB.userId);
    const displayNameB = profileB.display_name || profileB.username || "NEXTGEN user";
    const searchTerm = profileB.username || profileB.display_name;
    expect(searchTerm?.length).toBeGreaterThanOrEqual(2);

    // Exercise the actual search and create-conversation UI as Account A.
    await pageA.goto("/messaging/");
    await attachTestClient(pageA);
    await pageA.locator("#user-search").fill(searchTerm);
    const resultButton = pageA.locator(".user-result").filter({ hasText: displayNameB });
    await expect(resultButton).toBeVisible({ timeout: 15000 });
    await resultButton.click();

    const aConversations = await pageA.evaluate(async () => {
      const result = await window.__nextgenE2EClient.rpc("list_direct_conversations");
      if (result.error) throw result.error;
      return result.data;
    });
    const fromA = aConversations.find((item) => item.other_user_id === signedB.userId);
    expect(fromA).toBeTruthy();

    const bConversations = await pageB.evaluate(async () => {
      const result = await window.__nextgenE2EClient.rpc("list_direct_conversations");
      if (result.error) throw result.error;
      return result.data;
    });
    const fromB = bConversations.find((item) => item.conversation_id === fromA.conversation_id);
    expect(fromB).toBeTruthy();

    await Promise.all([
      openConversation(pageA, fromA.display_name),
      openConversation(pageB, fromB.display_name)
    ]);

    const messageA = "Realtime check A " + Date.now();
    const messageB = "Realtime check B " + Date.now();
    const inserted = await pageA.evaluate(async ({ conversationId, body }) => {
      const result = await window.__nextgenE2EClient.from("direct_messages")
        .insert({ conversation_id: conversationId, body }).select("id").single();
      if (result.error) throw result.error;
      return result.data;
    }, { conversationId: fromA.conversation_id, body: messageA });
    expect(inserted.id).toBeTruthy();
    await expect(pageB.locator("#messages")).toContainText(messageA, { timeout: 15000 });

    await pageB.locator("#message-input").fill(messageB);
    await pageB.locator("#send-button").click();
    await expect(pageA.locator("#messages")).toContainText(messageB, { timeout: 15000 });

    const [readA, readB] = await Promise.all([
      pageA.evaluate(async (id) => window.__nextgenE2EClient.from("direct_messages").select("id").eq("conversation_id", id), fromA.conversation_id),
      pageB.evaluate(async (id) => window.__nextgenE2EClient.from("direct_messages").select("id").eq("conversation_id", id), fromA.conversation_id)
    ]);
    expect(readA.error).toBeFalsy();
    expect(readB.error).toBeFalsy();
    expect(readA.data.length).toBeGreaterThanOrEqual(2);
    expect(readB.data.length).toBeGreaterThanOrEqual(2);

    if (accountC.email && accountC.password) {
      contextC = await browser.newContext();
      const pageC = await contextC.newPage();
      await pageC.goto("/account/auth.html");
      const signedC = await signInThroughSupabase(pageC, accountC);
      test.skip(signedC.mfaRequired, "The optional isolation account requires an additional TOTP step.");
      expect(signedC.userId).not.toBe(signedA.userId);
      expect(signedC.userId).not.toBe(signedB.userId);
      const outsiderRead = await pageC.evaluate(async (id) =>
        window.__nextgenE2EClient.from("direct_messages").select("id").eq("conversation_id", id), fromA.conversation_id);
      expect(outsiderRead.error).toBeFalsy();
      expect(outsiderRead.data).toHaveLength(0);
      const outsiderWrite = await pageC.evaluate(async (id) =>
        window.__nextgenE2EClient.from("direct_messages").insert({ conversation_id: id, body: "Unauthorized isolation probe" }),
      fromA.conversation_id);
      expect(outsiderWrite.error).toBeTruthy();
    }
  } finally {
    await contextA.close();
    await contextB.close();
    if (contextC) await contextC.close();
  }
});
