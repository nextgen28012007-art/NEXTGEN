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
  expect(accountA.email, "Account A outsider-isolation email must be configured in GitHub Actions Secrets").toBeTruthy();
  expect(accountA.password, "Account A outsider-isolation password must be configured in GitHub Actions Secrets").toBeTruthy();
  expect(accountB.email, "Account B email must be configured in GitHub Actions Secrets").toBeTruthy();
  expect(accountB.password, "Account B password must be configured in GitHub Actions Secrets").toBeTruthy();
  expect(accountC.email, "Account C email must be configured in GitHub Actions Secrets").toBeTruthy();
  expect(accountC.password, "Account C password must be configured in GitHub Actions Secrets").toBeTruthy();

  const contextB = await browser.newContext();
  const contextC = await browser.newContext();
  let contextA;
  try {
    const pageB = await contextB.newPage();
    const pageC = await contextC.newPage();
    await pageB.goto("/account/auth.html");
    await pageC.goto("/account/auth.html");
    const [signedB, signedC] = await Promise.all([
      signInThroughSupabase(pageB, accountB),
      signInThroughSupabase(pageC, accountC)
    ]);
    test.skip(signedB.mfaRequired || signedC.mfaRequired,
      "A B/C test account requires an additional TOTP step; configure the dedicated test-account MFA flow before running this test.");
    expect(signedB.userId).not.toBe(signedC.userId);

    const profileC = await pageC.evaluate(async (userId) => {
      const result = await window.__nextgenE2EClient.from("user_profiles")
        .select("display_name,username").eq("id", userId).single();
      if (result.error) throw result.error;
      return result.data;
    }, signedC.userId);
    const searchTerm = profileC.username || profileC.display_name;
    expect(searchTerm?.length).toBeGreaterThanOrEqual(2);

    // Exercise the actual search and create-conversation UI as Account B.
    await pageB.goto("/messaging/");
    await attachTestClient(pageB);
    await pageB.locator("#user-search").fill(searchTerm);
    const resultButton = pageB.locator(".user-result[data-user-id=\"" + signedC.userId + "\"]");
    await expect(resultButton).toBeVisible({ timeout: 15000 });
    await resultButton.click();

    // The UI click starts an asynchronous RPC. Wait for the conversation to
    // exist before reading the list; click() only waits for event dispatch.
    await expect.poll(async () => {
      const result = await pageB.evaluate(async () => {
        const response = await window.__nextgenE2EClient.rpc("list_direct_conversations");
        if (response.error) throw response.error;
        return response.data || [];
      });
      return result.some((item) => item.other_user_id === signedC.userId);
    }, { timeout: 20000, intervals: [250, 500, 1000] }).toBe(true);

    const bConversations = await pageB.evaluate(async () => {
      const result = await window.__nextgenE2EClient.rpc("list_direct_conversations");
      if (result.error) throw result.error;
      return result.data;
    });
    const fromB = bConversations.find((item) => item.other_user_id === signedC.userId);
    expect(fromB, "Conversation creation should finish after selecting the search result").toBeTruthy();

    const cConversations = await pageC.evaluate(async () => {
      const result = await window.__nextgenE2EClient.rpc("list_direct_conversations");
      if (result.error) throw result.error;
      return result.data;
    });
    const fromC = cConversations.find((item) => item.conversation_id === fromB.conversation_id);
    expect(fromC).toBeTruthy();

    await Promise.all([
      openConversation(pageB, fromB.conversation_id),
      openConversation(pageC, fromC.conversation_id)
    ]);

    const messageB = "<img src=x onerror=alert(1)> Realtime check B " + Date.now();
    const messageC = "Realtime check C " + Date.now();
    await pageB.locator("#message-input").fill(messageB);
    await pageB.locator("#send-button").click();
    await expect(pageC.locator("#messages")).toContainText(messageB, { timeout: 15000 });
    await expect(pageC.locator("#messages img")).toHaveCount(0);

    await pageC.locator("#message-input").fill(messageC);
    await pageC.locator("#send-button").click();
    await expect(pageB.locator("#messages")).toContainText(messageC, { timeout: 15000 });

    const [readB, readC] = await Promise.all([
      pageB.evaluate(async (id) => window.__nextgenE2EClient.from("direct_messages").select("id").eq("conversation_id", id), fromB.conversation_id),
      pageC.evaluate(async (id) => window.__nextgenE2EClient.from("direct_messages").select("id").eq("conversation_id", id), fromB.conversation_id)
    ]);
    expect(readB.error).toBeFalsy();
    expect(readC.error).toBeFalsy();
    expect(readB.data.length).toBeGreaterThanOrEqual(2);
    expect(readC.data.length).toBeGreaterThanOrEqual(2);

    // Account A is mandatory: never report a passing run without outsider isolation.
    contextA = await browser.newContext();
    const pageA = await contextA.newPage();
    await pageA.goto("/account/auth.html");
    const signedA = await signInThroughSupabase(pageA, accountA);
    test.skip(signedA.mfaRequired, "Account A requires an additional TOTP step; configure the dedicated test-account MFA flow.");
    expect(signedA.userId).not.toBe(signedB.userId);
    expect(signedA.userId).not.toBe(signedC.userId);
    const outsiderRead = await pageA.evaluate(async (id) =>
      window.__nextgenE2EClient.from("direct_messages").select("id").eq("conversation_id", id), fromB.conversation_id);
    expect(outsiderRead.error).toBeFalsy();
    expect(outsiderRead.data).toHaveLength(0);
    const outsiderWrite = await pageA.evaluate(async (id) =>
      window.__nextgenE2EClient.from("direct_messages").insert({ conversation_id: id, body: "Unauthorized isolation probe" }),
    fromB.conversation_id);
    expect(outsiderWrite.error).toBeTruthy();
  } finally {
    await contextB.close();
    await contextC.close();
    if (contextA) await contextA.close();
  }
});
