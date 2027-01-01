import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const cfg = window.NEXTGEN_AI_ADMIN_CONFIG || {};
const app = document.querySelector("#app");
const toast = document.querySelector("#toast");
let supabase;

const roles = [
  ["🧭","AI CEO","Executive coordination"],
  ["🏢","AI General Manager","Company-wide operations"],
  ["📋","AI Project Manager","Projects and delivery"],
  ["🗂️","AI Department Managers","Department-level coordination"],
  ["🎨","AI Designer","Product and brand design"],
  ["💻","AI Developer","Engineering and implementation"],
  ["🧪","AI Tester / QA","Quality and release checks"],
  ["📣","AI Marketing Manager","Marketing and growth"],
  ["🎧","AI Support Manager","Customer support operations"],
  ["👥","AI HR Manager","AI workforce administration"],
  ["🛡️","AI Security Manager","Security monitoring and recommendations"],
  ["📊","AI Finance Manager","Financial records and analysis"]
];

function show(html){app.innerHTML=html}
function notify(message){toast.textContent=message;toast.classList.add("show");setTimeout(()=>toast.classList.remove("show"),2400)}
function esc(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}

function showLogin(){
  show('<section class="auth panel"><span class="eyebrow">CHAIRMAN ACCESS</span><h1>Secure sign-in required</h1><p>Sign in using the NEXTGEN secure authentication flow. After signing in, return to this Chairman console; it will verify Chairman/Owner permission on the server before showing privileged controls.</p><a class="link-button" href="../account/auth.html">Continue to secure sign-in →</a><p class="muted">This AI console is separate from the public User Panel.</p></section>');
}

function renderConsole(ownerData){
  const s=ownerData?.stats||{};
  show(`
    <header class="topbar"><div class="brand">NEXTGEN</div><div class="chairman-chip">♛ CHAIRMAN OFFICE</div></header>
    <section class="hero">
      <span class="eyebrow">AI CORPORATE MANAGEMENT</span>
      <h1>Chairman Control Center</h1>
      <p>One human Chairman. An AI-led management structure. AI departments will report, recommend and execute only within the permissions approved by the Chairman.</p>
      <div class="status-row"><span class="status">Owner identity verified</span><span class="status pending">AI runtime: not connected</span><span class="status pending">Approval workflow: not connected</span></div>
    </section>
    <section class="section">
      <div class="section-head"><div><h2>AI Executive & Department Team</h2><div class="muted">Planned roles · no agent is represented as active yet</div></div></div>
      <div class="grid">${roles.map(([icon,name,desc])=>`<article class="tile"><div class="tile-head"><div class="tile-icon">${icon}</div><div><h3>${name}</h3><div class="role">${desc}</div></div></div><span class="pill">Awaiting agent setup</span></article>`).join("")}</div>
    </section>
    <section class="section panel authority">
      <div class="eyebrow">CHAIRMAN AUTHORITY</div><h2>All major decisions require your approval</h2>
      <p>AI agents may analyse, prepare plans and recommend actions. They cannot independently approve major strategy, budgets, hiring or removal of agents, sensitive security changes, contracts, or production releases.</p>
    </section>
    <section class="section panel">
      <div class="panel-title"><div><h2>Chairman Approval Center</h2><div class="muted">High-impact actions will appear here for your decision.</div></div><span class="pill">Not connected</span></div>
      <div class="empty" style="margin-top:12px">Approval records are not connected yet. No real approval request or action is being processed by this screen.</div>
    </section>
    <section class="section panel">
      <div class="panel-title"><div><h2>Executive Reports</h2><div class="muted">CEO, General Manager and department reports.</div></div><span class="pill">Not connected</span></div>
      <div class="empty" style="margin-top:12px">AI report generation and scheduled reporting are not connected yet.</div>
    </section>
    <section class="section panel">
      <h2>Verified platform snapshot</h2><p class="muted">Read-only information returned by the existing Owner-guarded database function.</p>
      <div class="status-row"><span class="status">Accounts: ${esc(s.users??"—")}</span><span class="status">Verified: ${esc(s.verified_users??"—")}</span><span class="status">Active roles: ${esc(s.active_roles??"—")}</span></div>
      <div class="actions"><button class="secondary" id="refresh">Refresh snapshot</button><button id="signout">Sign out</button></div>
    </section>
    <footer class="footer">NEXTGEN · Chairman AI Management · Separate from User Panel</footer>
  `);
  document.querySelector("#refresh").addEventListener("click",loadOwner);
  document.querySelector("#signout").addEventListener("click",async()=>{await supabase.auth.signOut();showLogin()});
}

async function loadOwner(){
  const {data:{session}}=await supabase.auth.getSession();
  if(!session){showLogin();return}
  show('<section class="loading-card"><span class="eyebrow">PRIVILEGED ACCESS CHECK</span><h1>Verifying Chairman authority…</h1><p>Checking the active Owner assignment and required authentication assurance with the database.</p></section>');
  const {data,error}=await supabase.rpc("owner_admin_snapshot");
  if(error){
    show(`<section class="auth panel"><span class="eyebrow">ACCESS CONTROL</span><h1>Chairman access not verified</h1><p class="notice error">${esc(error.message)}</p><p>Only the active Owner account can open this console. If authenticator verification is required, complete it through the secure sign-in flow.</p><div class="actions"><a class="link-button" href="../account/auth.html">Verify and continue</a><button class="secondary" id="back">Return</button></div></section>`);
    document.querySelector("#back")?.addEventListener("click",showLogin);
    return;
  }
  renderConsole(data);
}

if(!cfg.url||!cfg.publishableKey){show('<section class="loading-card"><h1>Configuration required</h1><p>Set the public Supabase URL and publishable key in ai-admin/config.js. Never add secret keys to browser code.</p></section>')}
else{
  supabase=createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  loadOwner();
}
