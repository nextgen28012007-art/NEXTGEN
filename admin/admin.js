import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const $ = (s) => document.querySelector(s);
const app = $("#app");
const toast = $("#toast");
let supabase = null;
let snapshot = null;
let session = null;

function notify(message, kind = "") {
  if (!toast) return;
  toast.textContent = message;
  toast.className = "toast show " + kind;
  window.setTimeout(() => toast.className = "toast", 2600);
}
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function configReady() {
  return cfg.url && cfg.publishableKey && !cfg.publishableKey.includes("PASTE_");
}
function showSetup() {
  app.innerHTML = `<section class="auth"><div class="card"><span class="eyebrow">NEXTGEN OWNER CONSOLE</span><h1>Connect Supabase</h1><p>Paste the project's public publishable key into <code>admin/config.js</code>. Never use a service-role or secret key in browser files.</p><div class="notice">Project URL is already configured. The publishable key is still missing, so the live dashboard is safely locked until it is added.</div><a href="https://supabase.com/dashboard/project/pmxplsuezcyxcvypvkmt/settings/api">Open Supabase API settings →</a></div></section>`;
}
function showLogin() {
  app.innerHTML = `<section class="auth"><form class="card" id="loginForm"><span class="eyebrow">SECURE OWNER ACCESS</span><h1>Sign in</h1><p>Use the verified NEXTGEN Owner account. Only the Owner can open this console.</p><div class="field"><label for="email">Email</label><input id="email" type="email" autocomplete="username" required></div><div class="field"><label for="password">Password</label><input id="password" type="password" autocomplete="current-password" required></div><button type="submit">Sign in securely</button><p id="loginError" class="error" role="alert"></p><p class="muted">User Panel remains separate: <a href="../account/">Open User Panel</a></p></form></section>`;
  $("#loginForm").addEventListener("submit", async e => {
    e.preventDefault();
    $("#loginError").textContent = "";
    const {error} = await supabase.auth.signInWithPassword({email:$("#email").value.trim(),password:$("#password").value});
    if (error) { $("#loginError").textContent = error.message; return; }
    await loadOwnerConsole();
  });
}
function renderDashboard(data) {
  const s = data.stats || {};
  app.innerHTML = `
    <header class="top"><a class="brand" href="../index.html">NEXTGEN <b>✦</b></a><nav><a href="index.html">Owner Dashboard</a><a href="roles.html">Role Management</a><a href="account-requests.html">Account Requests</a><a href="community-moderation.html">Community Moderation</a><a href="../account/">User Panel ↗</a><button id="signOut" class="secondary">Sign out</button></nav></header>
    <section class="hero"><div><span class="eyebrow">OWNER CONTROL CENTER</span><h1>Welcome, Owner</h1><p>Platform overview, user access and security activity. This console is separate from the User Panel.</p><span class="tag">OWNER VERIFIED · LIVE DATABASE</span></div><div class="orb">♛</div></section>
    <div class="grid">
      <article class="card"><small>Total accounts</small><div class="metric">${esc(s.users ?? 0)}</div></article>
      <article class="card"><small>Verified accounts</small><div class="metric">${esc(s.verified_users ?? 0)}</div></article>
      <article class="card"><small>Active role assignments</small><div class="metric">${esc(s.active_roles ?? 0)}</div></article>
      <article class="card"><small>Business workspaces</small><div class="metric">${esc(s.business_workspaces ?? 0)}</div></article>
    </div>
    <section class="section"><div class="section-head"><div><h2>Account directory</h2><p class="muted">Latest 100 accounts. Email is visible only to the authenticated Owner.</p></div><a href="roles.html">Manage roles and permissions →</a></div><div class="table-wrap"><table><thead><tr><th>Account</th><th>Verification</th><th>Roles</th><th>Explicit permissions</th></tr></thead><tbody>${(data.users||[]).map(u=>`<tr><td>${esc(u.display_name||"NEXTGEN Member")}<small>${esc(u.email||"No email")} · ${esc(u.id)}</small></td><td>${u.email_confirmed?'<span class="success">Verified</span>':'<span class="status">Pending</span>'}</td><td><div class="chips">${(u.roles||[]).map(r=>`<span class="chip">${esc(r)}</span>`).join("")||"member (default)"}</div></td><td><div class="chips">${(u.permissions||[]).map(p=>`<span class="chip">${esc(p)}</span>`).join("")||"None"}</div></td></tr>`).join("")||'<tr><td colspan="4">No accounts found.</td></tr>'}</tbody></table></div></section>
    <section class="section"><div class="section-head"><div><h2>Recent security activity</h2><p class="muted">Latest 20 audit events.</p></div></div><div class="table-wrap"><table><thead><tr><th>Action</th><th>Target</th><th>Actor</th><th>Time</th></tr></thead><tbody>${(data.recent_audit||[]).map(a=>`<tr><td>${esc(a.action_code)}</td><td>${esc(a.target_type||"—")}<small>${esc(a.target_id||"")}</small></td><td>${esc(a.actor_user_id||"System/bootstrap")}</td><td>${esc(new Date(a.created_at).toLocaleString())}</td></tr>`).join("")||'<tr><td colspan="4">No audit events.</td></tr>'}</tbody></table></div></section>
    <div class="notice">Security: role changes are enforced by PostgreSQL RPCs, not by hiding interface controls. The dashboard reads the latest 100 users and 20 audit events. User Panel and Admin Panel are kept separate.</div>`;
  $("#signOut").addEventListener("click", async()=>{await supabase.auth.signOut();session=null;showLogin();});
}
async function loadOwnerConsole() {
  const {data:{session:current}} = await supabase.auth.getSession();
  session=current;
  if (!session) { showLogin(); return; }
  app.innerHTML='<section class="auth"><div class="card"><h2>Checking Owner access…</h2><p class="muted">Verifying your session and server-side role.</p></div></section>';
  const {data,error} = await supabase.rpc("owner_admin_snapshot");
  if (error) {
    await supabase.auth.signOut();
    app.innerHTML=`<section class="auth"><div class="card"><span class="eyebrow">ACCESS DENIED</span><h1>Owner access required</h1><p class="error">${esc(error.message)}</p><p class="muted">This account is not authorized for the Owner console.</p><button id="backLogin">Return to sign in</button></div></section>`;
    $("#backLogin").addEventListener("click",showLogin);
    return;
  }
  snapshot=data;
  renderDashboard(snapshot);
}
if (!configReady()) showSetup();
else {
  supabase=createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  supabase.auth.onAuthStateChange((_event)=>{});
  loadOwnerConsole();
}
