/* NEXTGEN multi-page account and recovery flows. Passwords never leave the current page. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
  const supabaseSdk = window.supabase;
  const page = document.body.dataset.authFlow;
  const KEY = "nextgen.auth.flow.v1";
  let client;
  const status = $("auth-message");
  const show = (message, kind="info") => {
    if (!status) return;
    status.textContent = message;
    status.dataset.kind = kind;
    status.classList.toggle("error", kind === "error");
    status.classList.toggle("success", kind === "success");
  };
  const busy = (button, on, label="Please wait…") => {
    if (!button) return;
    if (on) {
      button.dataset.oldText ||= button.textContent;
      button.disabled = true;
      button.textContent = label;
    } else {
      button.disabled = false;
      if (button.dataset.oldText) button.textContent = button.dataset.oldText;
      delete button.dataset.oldText;
    }
  };
  const readFlow = () => {
    try { return JSON.parse(sessionStorage.getItem(KEY) || "{}"); }
    catch { return {}; }
  };
  const saveFlow = (data) => sessionStorage.setItem(KEY, JSON.stringify({...readFlow(), ...data}));
  const clearFlow = () => sessionStorage.removeItem(KEY);
  const go = (path) => location.assign(path);
  const loginUrl = "../auth.html";
  const dashboardUrl = "../index.html";
  const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));
  const request = async (promise, label) => {
    let timer;
    try {
      return await Promise.race([
        promise,
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(label + " timed out. Please try again.")), 20000); })
      ]);
    } finally { clearTimeout(timer); }
  };
  async function ensureUsername(user, displayName="") {
    if (!user?.id) throw new Error("Account session is missing. Please sign in again.");
    for (let attempt=0; attempt<4; attempt++) {
      const existing = await request(client.from("user_profiles").select("username").eq("id", user.id).maybeSingle(), "Profile check");
      if (existing.error) throw existing.error;
      if (existing.data?.username) return existing.data.username;
      if (!existing.data) { await wait(350); continue; }
      const source = (displayName || user.user_metadata?.display_name || user.email?.split("@")[0] || "nextgen")
        .normalize("NFKD").replace(/[^A-Za-z0-9_]/g, "").toLowerCase();
      const base = (source || "nextgen").slice(0, 20).padEnd(3, "x");
      const bytes = new Uint32Array(1);
      crypto.getRandomValues(bytes);
      const candidate = base + "_" + String(bytes[0] % 1000000).padStart(6, "0");
      const saved = await request(client.from("user_profiles").update({username:candidate, updated_at:new Date().toISOString()}).eq("id", user.id).select("username").maybeSingle(), "Username creation");
      if (!saved.error && saved.data?.username) return saved.data.username;
      if (saved.error && saved.error.code !== "23505") throw saved.error;
    }
    throw new Error("Your account was created, but the automatic username could not be saved. Please contact NEXTGEN Support before continuing.");
  }
  async function submit(formId, label, fn) {
    const form = $(formId);
    if (!form) return;
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const button = event.submitter || form.querySelector('button[type="submit"]');
      busy(button, true, label);
      try { await fn(); }
      catch (error) { show(error?.message || "The request could not be completed. Please try again.", "error"); }
      finally { busy(button, false); }
    });
  }
  function init() {
    if (typeof supabaseSdk?.createClient !== "function") throw new Error("Supabase SDK could not load. Refresh and try again.");
    if (!cfg.url || !cfg.publishableKey) throw new Error("NEXTGEN Supabase configuration is missing.");
    client = supabaseSdk.createClient(cfg.url, cfg.publishableKey, {
      auth:{persistSession:true, autoRefreshToken:true, detectSessionInUrl:true, flowType:"pkce"}
    });

    if (page === "register-details") {
      submit("register-details-form", "Continue…", async () => {
        const fullName = $("full-name").value.trim();
        const email = $("register-email").value.trim().toLowerCase();
        saveFlow({fullName,email});
        go("password.html");
      });
    }

    if (page === "register-password") {
      const flow = readFlow();
      if (!flow.email || !flow.fullName) { go("index.html"); return; }
      submit("register-password-form", "Creating account…", async () => {
        const password = $("register-password").value;
        if (password !== $("confirm-password").value) throw new Error("Passwords do not match.");
        const result = await request(client.auth.signUp({
          email:flow.email, password,
          options:{emailRedirectTo:location.origin + "/account/auth.html", data:{display_name:flow.fullName}}
        }), "Registration");
        if (result.error) throw result.error;
        if (result.data?.session && result.data?.user) {
          await ensureUsername(result.data.user, flow.fullName);
          clearFlow();
          go("success.html");
          return;
        }
        go("verify.html");
      });
    }

    if (page === "register-verify") {
      const flow = readFlow();
      if (!flow.email) { go("index.html"); return; }
      $("verify-email").textContent = flow.email;
      submit("register-verify-form", "Verifying…", async () => {
        const token = $("verify-code").value.trim();
        if (!/^\\d{8}$/.test(token)) throw new Error("Enter the 8-digit code sent to your email.");
        const result = await request(client.auth.verifyOtp({email:flow.email, token, type:"signup"}), "Email verification");
        if (result.error) throw result.error;
        if (!result.data?.user) throw new Error("Email verification did not return an account session.");
        await ensureUsername(result.data.user, flow.fullName);
        clearFlow();
        go("success.html");
      });
      $("resend-code")?.addEventListener("click", async () => {
        const button=$("resend-code"); busy(button,true,"Sending…");
        try {
          const result=await request(client.auth.resend({type:"signup",email:flow.email}),"Code request");
          if(result.error) throw result.error;
          show("If this email is awaiting verification, a new code has been requested.","success");
        } catch(error) { show(error.message,"error"); }
        finally { busy(button,false); }
      });
    }

    if (page === "register-success") {
      client.auth.getSession().then(({data}) => {
        if (data?.session) ensureUsername(data.session.user).catch(error=>show(error.message,"error"));
      });
      $("go-login")?.addEventListener("click", () => { clearFlow(); go(dashboardUrl); });
    }

    if (page === "recovery-email") {
      submit("recovery-email-form", "Sending code…", async () => {
        const email=$("recovery-email").value.trim().toLowerCase();
        const result=await request(client.auth.resetPasswordForEmail(email,{redirectTo:location.origin+"/account/auth.html"}),"Recovery request");
        if(result.error) throw result.error;
        saveFlow({recoveryEmail:email});
        go("verify.html");
      });
    }

    if (page === "recovery-verify") {
      const flow=readFlow();
      if(!flow.recoveryEmail){go("index.html");return;}
      $("recovery-email-display").textContent=flow.recoveryEmail;
      submit("recovery-verify-form","Verifying…",async()=>{
        const token=$("recovery-code").value.trim();
        if(!/^\\d{8}$/.test(token)) throw new Error("Enter the 8-digit recovery code sent to your email.");
        const result=await request(client.auth.verifyOtp({email:flow.recoveryEmail,token,type:"recovery"}),"Recovery verification");
        if(result.error) throw result.error;
        if(!result.data?.session) throw new Error("Recovery verification did not create a valid session.");
        go("new-password.html");
      });
    }

    if (page === "recovery-new-password") {
      submit("new-password-form","Updating password…",async()=>{
        const {data,error:sessionError}=await request(client.auth.getSession(),"Session check");
        if(sessionError) throw sessionError;
        if(!data?.session) throw new Error("Your recovery session has expired. Request a new reset code.");
        const password=$("new-password").value;
        if(password!==$("confirm-new-password").value) throw new Error("Passwords do not match.");
        const result=await request(client.auth.updateUser({password}),"Password update");
        if(result.error) throw result.error;
        await client.auth.signOut();
        clearFlow();
        go("success.html");
      });
    }

    if (page === "recovery-success") {
      $("go-login")?.addEventListener("click",()=>go(loginUrl));
    }
    document.documentElement.dataset.authBoot="ready";
  }
  try { init(); }
  catch(error) { document.documentElement.dataset.authBoot="error"; show(error.message,"error"); }
})();