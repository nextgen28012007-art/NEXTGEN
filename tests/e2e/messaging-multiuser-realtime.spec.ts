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
    const searchTerm = profileB.username || profileB.display_name;
    expect(searchTerm?.length).toBeGreaterThanOrEqual(2);

    // Exercise the actual search and create-conversation UI as Account A.
    await pageA.goto("/messaging/");
    await attachTestClient(pageA);
    await pageA.locator("#user-search").fill(searchTerm);
    const resultButton = pageA.locator(".user-result[data-user-id=\"" + signedB.userId + "\"]");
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
      openConversation(pageA, fromA.conversation_id),
      openConversation(pageB, fromB.conversation_id)
    ]);

    const messageA = "<img src=x onerror=alert(1)> Realtime check A " + Date.now();
    const messageB = "Realtime check B " + Date.now();
    await pageA.locator("#message-input").fill(messageA);
    await pageA.locator("#send-button").click();
    await expect(pageB.locator("#messages")).toContainText(messageA, { timeout: 15000 });
    await expect(pageB.locator("#messages img")).toHaveCount(0);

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

      // Create the other two private pairs and prove each third account is denied.
      const directAC = await pageA.evaluate(async (targetId) => {
        const result = await window.__nextgenE2EClient.rpc("create_direct_conversation", { p_target_user_id: targetId });
        if (result.error) throw result.error;
        return result.data;
      }, signedC.userId);
      const directCB = await pageC.evaluate(async (targetId) => {
        const result = await window.__nextgenE2EClient.rpc("create_direct_conversation", { p_target_user_id: targetId });
        if (result.error) throw result.error;
        return result.data;
      }, signedB.userId);
      const pairMessageAC = "A-C private " + Date.now();
      const pairMessageCB = "C-B private " + Date.now();
      const [insertAC, insertCB] = await Promise.all([
        pageA.evaluate(async ({ id, body }) => window.__nextgenE2EClient.from("direct_messages").insert({ conversation_id: id, body }), { id: directAC, body: pairMessageAC }),
        pageC.evaluate(async ({ id, body }) => window.__nextgenE2EClient.from("direct_messages").insert({ conversation_id: id, body }), { id: directCB, body: pairMessageCB })
      ]);
      expect(insertAC.error).toBeFalsy();
      expect(insertCB.error).toBeFalsy();

      const [aSeesCB, bSeesAC, cSeesAB] = await Promise.all([
        pageA.evaluate(async (id) => window.__nextgenE2EClient.from("direct_messages").select("id").eq("conversation_id", id), directCB),
        pageB.evaluate(async (id) => window.__nextgenE2EClient.from("direct_messages").select("id").eq("conversation_id", id), directAC),
        pageC.evaluate(async (id) => window.__nextgenE2EClient.from("direct_messages").select("id").eq("conversation_id", id), fromA.conversation_id)
      ]);
      expect(aSeesCB.error).toBeFalsy();
      expect(aSeesCB.data).toHaveLength(0);
      expect(bSeesAC.error).toBeFalsy();
      expect(bSeesAC.data).toHaveLength(0);
      expect(cSeesAB.error).toBeFalsy();
      expect(cSeesAB.data).toHaveLength(0);

      // Use the real UI to create a three-person group; all members must see it.
      const groupName = "A-B-C group " + Date.now();
      const termB = profileB.username || profileB.display_name;
      const profileC = await pageC.evaluate(async (userId) => {
        const result = await window.__nextgenE2EClient.from("user_profiles")
          .select("display_name,username").eq("id", userId).single();
        if (result.error) throw result.error;
        return result.data;
      }, signedC.userId);
      await pageA.goto("/messaging/");
      await attachTestClient(pageA);
      await pageA.locator("#group-mode-toggle").click();
      await pageA.locator("#user-search").fill(termB);
      await expect(pageA.locator(".user-result[data-user-id=\\" + signedB.userId + "\\"]")).toBeVisible({ timeout: 15000 });
      await pageA.locator(".user-result[data-user-id=\\" + signedB.userId + "\\"]").click();
      await pageA.locator("#user-search").fill(profileC.username || profileC.display_name);
      await expect(pageA.locator(".user-result[data-user-id=\\" + signedC.userId + "\\"]")).toBeVisible({ timeout: 15000 });
      await pageA.locator(".user-result[data-user-id=\\" + signedC.userId + "\\"]").click();
      await pageA.locator("#group-name").fill(groupName);
      await expect(pageA.locator("#create-group-button")).toBeEnabled();
      await pageA.locator("#create-group-button").click();
      const groups = await pageA.evaluate(async () => {
        const result = await window.__nextgenE2EClient.rpc("list_direct_conversations");
        if (result.error) throw result.error;
        return result.data;
      });
      const group = groups.find((item) => item.conversation_type === "group" && item.display_name === groupName);
      expect(group).toBeTruthy();

      await Promise.all([
        openConversation(pageA, group.conversation_id),
        openConversation(pageB, group.conversation_id),
        openConversation(pageC, group.conversation_id)
      ]);
      const groupMessage = "Visible to A B and C " + Date.now();
      await pageA.locator("#message-input").fill(groupMessage);
      await pageA.locator("#send-button").click();
      await expect(pageB.locator("#messages")).toContainText(groupMessage, { timeout: 15000 });
      await expect(pageC.locator("#messages")).toContainText(groupMessage, { timeout: 15000 });

      const [groupReadA, groupReadB, groupReadC] = await Promise.all([
        pageA.evaluate(async (id) => window.__nextgenE2EClient.from("direct_messages").select("id").eq("conversation_id", id), group.conversation_id),
        pageB.evaluate(async (id) => window.__nextgenE2EClient.from("direct_messages").select("id").eq("conversation_id", id), group.conversation_id),
        pageC.evaluate(async (id) => window.__nextgenE2EClient.from("direct_messages").select("id").eq("conversation_id", id), group.conversation_id)
      ]);
      expect(groupReadA.data?.length).toBeGreaterThan(0);
      expect(groupReadB.data?.length).toBeGreaterThan(0);
      expect(groupReadC.data?.length).toBeGreaterThan(0);
    }
  } finally {
    await contextA.close();
    await contextB.close();
    if (contextC) await contextC.close();
  }
});
