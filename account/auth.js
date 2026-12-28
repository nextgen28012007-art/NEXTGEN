/* NEXTGEN Account Access
 * Single Supabase client, explicit auth state, bounded requests, and non-blocking audit events.
 */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const config = window.NEXTGEN_SUPABASE_CONFIG || {};
  const sdk = window.supabase;
  const message = $("auth-message");
  const panels = ["register", "login", "forgot", "verify", "verify-otp", "recovery-otp", "new-password", "mfa"];
  let client = null;
  let pendingEmail = "";
  let pendingRecoveryEmail = "";
  let pendingMfa = null;

  const setStage = (stage) => {
    document.documentElement.dataset.authStage = stage;
  };

  function showMessage(text, kind = "info") {
    if (!message) return;
    message.textContent = text;
    message.classList.toggle("error", kind === "error");
    message.classList.toggle("success", kind === "success");
    message.classList.toggle("notice", kind === "info");
    message.dataset.kind = kind;
  }

  function setBusy(button, busy, label = "Please wait…") {
    if (!button) return;
    if (busy) {
      if (!button.dataset.originalText) button.dataset.originalText = button.textContent;
      button.disabled = true;
      button.textContent = label;
      return;
    }
    button.disabled = false;
    if (button.dataset.originalText) {
      button.textContent = button.dataset.originalText;
      delete button.dataset.originalText;
    }
  }

  function showPanel(name) {
    panels.forEach((panel) => {
      const element = $(panel + "-panel");
      if (element) element.hidden = panel !== name;
    });
    const secondary = ["forgot", "verify", "verify-otp", "recovery-otp", "new-password", "mfa"].includes(name);
    $("auth-tabs").hidden = secondary;
    $("auth-footnote").hidden = secondary;
    $("register-tab").setAttribute("aria-selected", String(name === "register"));
    $("login-tab").setAttribute("aria-selected", String(name === "login"));
    const headings = {
      register: ["Create your account", "Join NEXTGEN with one secure account."],
      login: ["Welcome back", "Sign in to continue to your workspace."],
      forgot: ["Reset your password", "Request a secure password reset."],
      verify: ["Verify your email", "Check your inbox for a confirmation link."],
      "verify-otp": ["Enter your email code", "Enter the 8-digit code sent to your email address."],
      "recovery-otp": ["Verify password reset", "Enter the 8-digit recovery code sent to your email."],
      "new-password": ["Choose a new password", "Set a new password for your NEXTGEN account."],
      mfa: ["Verify your identity", "Enter the current code from your authenticator app to continue."]
    };
    $("form-title").textContent = headings[name][0];
    $("form-subtitle").textContent = headings[name][1];
  }

  function withTimeout(promise, label, milliseconds = 20000) {
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = window.setTimeout(() => reject(new Error(
        label + " timed out. Check the connection to Supabase and try again."
      )), milliseconds);
    });
    return Promise.race([promise, timeout]).finally(() => window.clearTimeout(timer));
  }

  function destination() {
    const requested = new URLSearchParams(location.search).get("next");
    const allowed = {
      business: "../business/index.html",
      ai: "../ai/chat.html",
      payments: "../payments/",
      "account-requests": "../admin/account-requests.html",
      "community-moderation": "../admin/community-moderation.html",
      "owner-admin": "../admin/index.html",
      "role-management": "../admin/roles.html",
      "": "index.html"
    };
    return allowed[requested] || "index.html";
  }

  function callbackUrl() {
    return location.origin + location.pathname;
  }

  function normalizePhoneNumber(raw) {
    let phone = String(raw || "").trim().replace(/[\s().-]/g, "");
    if (phone.startsWith("00")) phone = "+" + phone.slice(2);
    if (/^01[3-9]\d{8}$/.test(phone)) phone = "+88" + phone;
    else if (/^8801[3-9]\d{8}$/.test(phone)) phone = "+" + phone;
    if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
      throw new Error("Enter a valid phone number with country code, for example +8801XXXXXXXXX.");
    }
    return phone;
  }

  function requireClient() {
    if (!client) throw new Error("Authentication is not ready. Refresh this page and try again.");
    return client;
  }

  async function runForm(formId, label, operation) {
    const form = $(formId);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const button = event.submitter || form.querySelector('button[type="submit"]');
      setBusy(button, true, label);
      setStage(formId + ":pending");
      try {
        await operation();
      } catch (error) {
        showMessage(error?.message || "The request could not be completed. Please try again.", "error");
        setStage(formId + ":error");
      } finally {
        setBusy(button, false);
      }
    });
  }

  async function continueAfterLogin(user) {
    const aal = await withTimeout(
      requireClient().auth.mfa.getAuthenticatorAssuranceLevel(),
      "Authenticator status check"
    );
    if (aal.error) throw aal.error;

    if (aal.data?.nextLevel === "aal2" && aal.data?.currentLevel !== "aal2") {
      const factors = await withTimeout(requireClient().auth.mfa.listFactors(), "Authenticator lookup");
      if (factors.error) throw factors.error;
      const factor = (factors.data?.totp || []).find(item => item.status === "verified");
      if (!factor) {
        throw new Error("This account requires an authenticator, but no verified authenticator is available. Sign in and set one up from User Panel → Security.");
      }
      const challenge = await withTimeout(
        requireClient().auth.mfa.challenge({ factorId: factor.id }),
        "Authenticator challenge"
      );
      if (challenge.error) throw challenge.error;
      pendingMfa = { factorId: factor.id, challengeId: challenge.data.id, user };
      showPanel("mfa");
      $("mfa-code").value = "";
      showMessage("Enter the current 6-digit code from your authenticator app.", "info");
      setStage("mfa:challenge");
      return;
    }
    await finishLogin(user, aal.data?.currentLevel === "aal2");
  }

  async function finishLogin(user, wasMfaVerified) {
    setStage(wasMfaVerified ? "mfa:success" : "login:success");
    showMessage(
      wasMfaVerified ? "Identity verified. Opening NEXTGEN…" : "Signed in successfully. Opening your NEXTGEN workspace…",
      "success"
    );

    requireClient().from("account_activity").insert({
      user_id: user.id,
      action_code: "account.signin",
      details: { source: "user_panel", mfa_verified: Boolean(wasMfaVerified) }
    }).then(({ error }) => {
      if (error) console.warn("NEXTGEN activity event was not saved:", error.message);
    }).catch(error => console.warn("NEXTGEN activity event was not saved:", error?.message || error));

    location.replace(destination());
  }

  async function initialize() {
    if (typeof sdk?.createClient !== "function") {
      throw new Error(window.__NEXTGEN_SUPABASE_SDK_ERROR || "The official Supabase browser SDK did not load.");
    }
    if (!config.url || !config.publishableKey || config.publishableKey.includes("PASTE_")) {
      throw new Error("Supabase URL or publishable key is missing in admin/config.js.");
    }

    client = sdk.createClient(config.url, config.publishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce"
      }
    });

    client.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        showPanel("new-password");
        showMessage("Recovery link verified. Choose a new password.", "success");
      }
    });

    $("register-tab").addEventListener("click", () => showPanel("register"));
    $("login-tab").addEventListener("click", () => showPanel("login"));
    $("switch-login")?.addEventListener("click", () => showPanel("login"));
    $("forgot-link").addEventListener("click", () => {
      showPanel("forgot");
      const identifier = $("login-email").value.trim();
      $("forgot-email").value = identifier.includes("@") ? identifier.toLowerCase() : "";
    });
    $("back-login").addEventListener("click", () => showPanel("login"));
    $("verify-otp-back-login").addEventListener("click", () => showPanel("login"));
    $("recovery-otp-back-login").addEventListener("click", () => showPanel("login"));

    await runForm("login-form", "Signing in…", async () => {
      setStage("login:request");
      showMessage("Connecting securely to NEXTGEN…", "info");
      const identifier = $("login-email").value.trim();
      const password = $("login-password").value;
      const credentials = identifier.includes("@")
        ? { email: identifier.toLowerCase() }
        : { phone: normalizePhoneNumber(identifier) };
      const result = await withTimeout(
        requireClient().auth.signInWithPassword({ ...credentials, password }),
        "Sign-in request",
        20000
      );
      if (result.error) throw result.error;
      if (!result.data?.session || !result.data?.user) {
        throw new Error("Supabase did not return a valid session. Please sign in again.");
      }

      await continueAfterLogin(result.data.user);
    });

    await runForm("mfa-form", "Verifying…", async () => {
      if (!pendingMfa) throw new Error("No authenticator challenge is active. Sign in again.");
      const code = $("mfa-code").value.trim();
      const result = await withTimeout(requireClient().auth.mfa.verify({
        factorId: pendingMfa.factorId,
        challengeId: pendingMfa.challengeId,
        code
      }), "Authenticator verification");
      if (result.error) throw result.error;
      const user = pendingMfa.user;
      pendingMfa = null;
      await finishLogin(user, true);
    });

    $("mfa-cancel").addEventListener("click", async () => {
      pendingMfa = null;
      await requireClient().auth.signOut();
      showPanel("login");
      showMessage("Sign in was cancelled. You can try again.", "info");
    });

    await runForm("register-form", "Creating account…", async () => {
      const password = $("register-password").value;
      if (password !== $("confirm-password").value) throw new Error("Passwords do not match.");
      pendingEmail = $("register-email").value.trim().toLowerCase();
      const result = await withTimeout(requireClient().auth.signUp({
        email: pendingEmail,
        password,
        options: {
          emailRedirectTo: callbackUrl(),
          data: { display_name: $("full-name").value.trim() }
        }
      }), "Registration request");
      if (result.error) throw result.error;
      // Supabase deliberately returns an empty identities array for an email
      // that already belongs to an account. Do not show a false OTP-success
      // state for repeated sign-ups: guide the user to sign in or recover access.
      if (Array.isArray(result.data?.user?.identities) && result.data.user.identities.length === 0) {
        $("login-email").value = pendingEmail;
        pendingEmail = "";
        showPanel("login");
        showMessage("An account may already exist with this email. Sign in, or use Forgot password if you cannot access it.", "error");
        return;
      }
      if (result.data?.session) {
        showMessage("Account created. Opening your User Panel…", "success");
        location.replace(destination());
        return;
      }
      $("verify-otp-email").textContent = pendingEmail;
      showPanel("verify-otp");
      showMessage("Supabase accepted the verification request. Email delivery is not confirmed yet; check your inbox and spam folder.", "info");
    });

    await runForm("verify-otp-form", "Verifying…", async () => {
      if (!pendingEmail) throw new Error("Registration email is missing. Please register again.");
      const token = $("verify-otp-code").value.trim();
      if (!/^\d{8}$/.test(token)) throw new Error("Enter the 8-digit code from your email.");
      const result = await withTimeout(requireClient().auth.verifyOtp({ email: pendingEmail, token, type: "signup" }), "Email code verification");
      if (result.error) throw result.error;
      if (!result.data?.user) throw new Error("Email verification could not be completed. Request a new code and try again.");
      pendingEmail = "";
      $("verify-otp-code").value = "";
      showMessage("Email verified successfully. Opening your NEXTGEN workspace…", "success");
      await continueAfterLogin(result.data.user);
    });

    $("resend-otp").addEventListener("click", async () => {
      if (!pendingEmail) { showMessage("Registration email is missing. Please register again.", "error"); return; }
      const button = $("resend-otp");
      setBusy(button, true, "Sending…");
      try {
        const result = await withTimeout(requireClient().auth.resend({ type: "signup", email: pendingEmail }), "Verification code request");
        if (result.error) throw result.error;
        showMessage("If this account is awaiting verification, a new 8-digit code has been requested.", "success");
      } catch (error) { showMessage(error?.message || "Could not request a new verification code.", "error"); }
      finally { setBusy(button, false); }
    });

    await runForm("forgot-form", "Sending…", async () => {
      const result = await withTimeout(requireClient().auth.resetPasswordForEmail(
        $("forgot-email").value.trim().toLowerCase(),
        { redirectTo: callbackUrl() }
      ), "Password recovery request");
      if (result.error) throw result.error;
      pendingRecoveryEmail = $("forgot-email").value.trim().toLowerCase();
      $("recovery-otp-email").textContent = pendingRecoveryEmail;
      $("recovery-otp-code").value = "";
      showPanel("recovery-otp");
      showMessage("If that email belongs to an account, a 8-digit recovery code has been requested. Check your inbox and spam folder.", "success");
    });

    await runForm("recovery-otp-form", "Verifying…", async () => {
      if (!pendingRecoveryEmail) throw new Error("Recovery email is missing. Request a new password reset code.");
      const token = $("recovery-otp-code").value.trim();
      if (!/^\d{8}$/.test(token)) throw new Error("Enter the 8-digit recovery code from your email.");
      const result = await withTimeout(requireClient().auth.verifyOtp({ email: pendingRecoveryEmail, token, type: "recovery" }), "Recovery code verification");
      if (result.error) throw result.error;
      if (!result.data?.session || !result.data?.user) throw new Error("The recovery code could not be verified. Request a new code and try again.");
      showPanel("new-password");
      showMessage("Recovery code verified. Choose a new password.", "success");
      $("new-password").focus();
    });

    await runForm("new-password-form", "Updating…", async () => {
      const password = $("new-password").value;
      if (password !== $("new-password-confirm").value) throw new Error("Passwords do not match.");
      const result = await withTimeout(requireClient().auth.updateUser({ password }), "Password update");
      if (result.error) throw result.error;
      await requireClient().auth.signOut();
      pendingRecoveryEmail = "";
      $("recovery-otp-code").value = "";
      history.replaceState(null, "", location.pathname);
      showPanel("login");
      showMessage("Password updated. Sign in with your new password.", "success");
    });

    // Publish readiness only after every form and tab handler is attached.
    // E2E and real users can now safely interact without racing initialization.
    document.documentElement.dataset.authBoot = "ready";
    setStage("ready");

    const hash = new URLSearchParams(location.hash.slice(1));
    if (hash.get("type") === "recovery") {
      showPanel("new-password");
      showMessage("Recovery link received. Choose a new password.", "success");
    } else if (hash.get("error_description")) {
      showMessage(hash.get("error_description"), "error");
    }

    const sessionResult = await withTimeout(requireClient().auth.getSession(), "Session check", 12000);
    if (sessionResult.error) throw sessionResult.error;
    if (sessionResult.data?.session) await continueAfterLogin(sessionResult.data.session.user);
  }

  initialize().catch((error) => {
    document.documentElement.dataset.authBoot = "error";
    setStage("initialization:error");
    showMessage("Authentication could not initialize: " + (error?.message || String(error)), "error");
  });
})();
