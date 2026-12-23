import { expect, Page } from "@playwright/test";
import { createHmac } from "node:crypto";

export const email = process.env.NEXTGEN_E2E_EMAIL || "";
export const password = process.env.NEXTGEN_E2E_PASSWORD || "";
export const hasCredentials = Boolean(email && password);
const totpSecret = (process.env.NEXTGEN_E2E_TOTP_SECRET || "").replace(/\s+/g, "").toUpperCase();

function currentTotp(secret: string): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const char of secret.replace(/=+$/, "")) {
    const value = alphabet.indexOf(char);
    if (value < 0) throw new Error("NEXTGEN_E2E_TOTP_SECRET must be a valid Base32 authenticator secret.");
    bits += value.toString(2).padStart(5, "0");
  }
  const bytes = Buffer.from(bits.match(/.{8}/g)?.map(byte => parseInt(byte, 2)) || []);
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const digest = createHmac("sha1", bytes).update(message).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1000000).padStart(6, "0");
}

// Fail before opening Chromium when GitHub Actions secrets are misconfigured.
// Never include credential values in assertion output or logs.
function assertE2ECredentials() {
  if (!hasCredentials) {
    throw new Error("E2E credentials are missing. Configure NEXTGEN_E2E_EMAIL and NEXTGEN_E2E_PASSWORD in GitHub Actions secrets.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("NEXTGEN_E2E_EMAIL is not a valid email address. Update that GitHub Actions secret; do not put a secret name or password in it.");
  }
  if (password.trim().length < 8) {
    throw new Error("NEXTGEN_E2E_PASSWORD is missing or too short. Update that GitHub Actions secret.");
  }
}

export async function signIn(page: Page, next = "index.html") {
  assertE2ECredentials();
  const diagnostics: string[] = [];
  const authRequests = new Map<string, number>();

  page.on("pageerror", error => diagnostics.push("pageerror: " + error.message));
  page.on("console", message => {
    if (message.type() === "error") diagnostics.push("console: " + message.text());
  });
  page.on("request", request => {
    if (request.url().includes("/auth/v1/token")) {
      authRequests.set(request.url(), Date.now());
      diagnostics.push("auth request started: " + request.method());
    }
  });
  page.on("response", response => {
    if (response.url().includes("/auth/v1/token")) {
      const started = authRequests.get(response.url());
      diagnostics.push("auth response: HTTP " + response.status() +
        (started ? " in " + (Date.now() - started) + "ms" : ""));
    }
  });
  page.on("requestfailed", request => {
    if (/supabase\.co|jsdelivr\.net|unpkg\.com/.test(request.url())) {
      diagnostics.push("request failed: " + request.url() + " — " +
        (request.failure()?.errorText || "unknown"));
    }
  });

  await page.goto("/account/auth.html?next=" + encodeURIComponent(next));
  await page.waitForFunction(
    () => ["ready", "error"].includes(document.documentElement.dataset.authBoot || ""),
    null,
    { timeout: 15000 }
  );

  if (await page.locator("html").getAttribute("data-auth-boot") !== "ready") {
    const text = (await page.locator("#auth-message").textContent())?.trim() || "No initialization message.";
    throw new Error("NEXTGEN auth initialization failed: " + text + ". " + diagnostics.join(" | "));
  }

  await page.getByRole("tab", { name: "Sign in" }).click();
  await page.locator("#login-email").fill(email);
  await page.locator("#login-password").fill(password);

  // Register the navigation wait before submitting so a fast redirect cannot
  // be missed by a later poll of the document that has already been replaced.
  const navigation = page.waitForURL(
    url => !url.pathname.endsWith("/account/auth.html"),
    { timeout: 30000 }
  ).then(() => true).catch(() => false);

  await page.locator("#login-form button[type=submit]").click();
  const redirected = await navigation;

  if (!redirected) {
    const stage = await page.locator("html").getAttribute("data-auth-stage").catch(() => null);
    if (stage === "mfa:challenge") {
      if (!totpSecret) {
        throw new Error("NEXTGEN sign-in reached the existing authenticator MFA challenge. Add NEXTGEN_E2E_TOTP_SECRET (Base32 test-account TOTP seed) to GitHub Actions secrets; production MFA remains enabled.");
      }
      await page.locator("#mfa-code").fill(currentTotp(totpSecret));
      const mfaNavigation = page.waitForURL(url => !url.pathname.endsWith("/account/auth.html"), { timeout: 30000 }).catch(() => null);
      await page.locator("#mfa-form button[type=submit]").click();
      await mfaNavigation;
    }
  }

  if (page.url().includes("/account/auth.html")) {
    const stage = await page.locator("html").getAttribute("data-auth-stage").catch(() => null);
    const message = page.locator("#auth-message");
    const text = await message.count()
      ? ((await message.textContent())?.trim() || "Empty message.")
      : "Auth page was replaced without reaching the expected destination.";
    throw new Error("NEXTGEN sign-in did not navigate. Stage: " + stage +
      ". Message: " + text +
      " Network/browser diagnostics: " + (diagnostics.slice(-15).join(" | ") || "none captured"));
  }

  await expect(page).not.toHaveURL(/account\/auth\.html/, { timeout: 5000 });
}
