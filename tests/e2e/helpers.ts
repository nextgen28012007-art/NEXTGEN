import { expect, Page } from "@playwright/test";

export const email = process.env.NEXTGEN_E2E_EMAIL || "";
export const password = process.env.NEXTGEN_E2E_PASSWORD || "";
export const hasCredentials = Boolean(email && password);

// Once MFA blocks the dedicated E2E login, stop repeating the same slow failure.
export let authBlockReason = "";

export function getAuthBlockReason() {
  return authBlockReason || process.env.NEXTGEN_E2E_AUTH_BLOCK_REASON || "";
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

  // Wait for either a successful redirect or the explicit MFA challenge state.
  // A password grant can succeed while Supabase still requires AAL2 verification;
  // waiting only for navigation caused every authenticated test to time out.
  await page.locator("#login-form button[type=submit]").click();
  const outcome = await page.waitForFunction(() => {
    const stage = document.documentElement.dataset.authStage || "";
    if (stage === "mfa:challenge") return "mfa";
    if (stage.endsWith(":error")) return "error";
    if (!location.pathname.endsWith("/account/auth.html")) return "redirected";
    return false;
  }, null, { timeout: 15000 }).catch(() => "timeout");

  if (outcome !== "redirected") {
    const stage = await page.locator("html").getAttribute("data-auth-stage").catch(() => null);
    const message = page.locator("#auth-message");
    const text = await message.count()
      ? ((await message.textContent())?.trim() || "Empty message.")
      : "Auth page was replaced without reaching the expected destination.";
    // Clear credentials before Playwright captures an automatic failure snapshot.
    await page.locator("#login-password").fill("").catch(() => {});
    const reason = outcome === "mfa"
      ? " This account has a verified Authenticator factor and requires AAL2. Use a dedicated E2E account without MFA; never place the Owner authenticator secret in CI."
      : outcome === "timeout"
        ? " The sign-in flow did not reach a redirect or a known auth state within 15 seconds."
        : "";
    if (outcome === "mfa") {
      authBlockReason = "The configured E2E account requires Authenticator MFA (AAL2). Use a dedicated test account without MFA; never disable Owner MFA or store the Owner authenticator secret in CI.";
      process.env.NEXTGEN_E2E_AUTH_BLOCK_REASON = authBlockReason;
    }
    throw new Error(
      "NEXTGEN sign-in did not navigate. Stage: " + stage +
      ". Message: " + text + "." + reason +
      " Network/browser diagnostics: " + (diagnostics.slice(-15).join(" | ") || "none captured")
    );
  }

  await expect(page).not.toHaveURL(/auth\.html$/, { timeout: 5000 });
}
