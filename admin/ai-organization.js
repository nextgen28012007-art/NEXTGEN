import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const cfg=window.NEXTGEN_SUPABASE_CONFIG||{};
const root=document.querySelector("#aiOrgApp");
const escapeHtml=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const agents=[
  {role:"CEO",name:"AI Chief Executive",scope:"Organization strategy, priorities and executive reporting",icon:"♛"},
  {role:"Project Manager",name:"AI Project Manager",scope:"Milestones, task assignment, blockers and delivery tracking",icon:"▦"},
  {role:"Designer",name:"AI Design Lead",scope:"Product design proposals, accessibility and design consistency",icon:"✧"},
  {role:"Developer",name:"AI Engineering Lead",scope:"Code proposals, implementation plans and isolated changes",icon:"⌘"},
  {role:"Tester / QA",name:"AI Quality Lead",scope:"Test plans, regression checks and release-readiness evidence",icon:"✓"},
  {role:"Marketing",name:"AI Marketing Lead",scope:"Campaign plans, content drafts and performance summaries",icon:"↗"},
  {role:"Support",name:"AI Support Lead",scope:"Support triage, knowledge drafts and escalation summaries",icon:"◉"}
];
function showError(title,message){
 root.innerHTML=`<section class="auth"><div class="card"><span class="eyebrow">CHAIRMAN ACCESS GATE</span><h1>${escapeHtml(title)}</h1><p class="error">${escapeHtml(message)}</p><p class="muted">Only the authenticated Chairman account with the required assurance level can access this workspace.</p><a href="../account/auth.html?next=owner-admin">Return to secure sign-in →</a><p><a href="index.html">Owner Dashboard</a></p></div></section>`;
}
function render(){
 root.innerHTML=`
 <header class="top"><a class="brand" href="index.html"><strong>NEXTGEN · CHAIRMAN</strong></a><nav><a href="index.html">Owner Dashboard</a><a href="ai-organization.html" aria-current="page">AI Organization</a><a href="roles.html">Role Management</a><a href="community-moderation.html">Moderation</a><a href="../account/">User Panel ↗</a></nav></header>
 <section class="hero"><div><span class="eyebrow">CHAIRMAN-ONLY CONTROL CENTER</span><h1>AI Organization</h1><p>One human Chairman. Seven specialized AI departments. Every consequential action remains under your control.</p><span class="tag">OWNER VERIFIED · DATABASE ACCESS CHECK PASSED</span></div><div class="orb" aria-hidden="true">♛</div></section>
 <section class="notice"><strong>Implementation status:</strong> This is the first secure workspace foundation. The department directory and approval rules are displayed, but AI agents are not yet connected to model providers, task execution tools or persistent work queues. No agent action is being simulated.</section>
 <section class="section"><div class="section-head"><div><h2>Executive structure</h2><p class="muted">All departments report to the Chairman. AI roles do not receive independent Owner privileges.</p></div><span class="tag">7 AI DEPARTMENTS</span></div>
 <div class="grid ai-agent-grid">${agents.map(a=>`<article class="card ai-agent"><div class="ai-agent-icon" aria-hidden="true">${a.icon}</div><small>AI DEPARTMENT</small><h3>${escapeHtml(a.name)}</h3><p>${escapeHtml(a.scope)}</p><span class="status">Not connected · setup required</span></article>`).join("")}</div></section>
 <section class="section"><h2>Chairman approval policy</h2><p class="muted">These are required governance boundaries for future agent integrations.</p><div class="table-wrap"><table><thead><tr><th>Action class</th><th>AI permission</th><th>Chairman control</th></tr></thead><tbody>
 <tr><td>Research, summaries and recommendations</td><td>Prepare independently</td><td>Review reports</td></tr>
 <tr><td>Drafts, plans and test proposals</td><td>Prepare in workspace</td><td>Approve before external use</td></tr>
 <tr><td>Code changes and database migrations</td><td>Propose in isolated branch / review environment</td><td>Review, test and authorize merge</td></tr>
 <tr><td>User data, roles and security settings</td><td>No independent privilege escalation</td><td>Explicit approval plus server-side authorization</td></tr>
 <tr><td>Payments, public communications and production release</td><td>Never execute autonomously</td><td>Explicit Chairman approval required</td></tr>
 </tbody></table></div></section>
 <section class="section"><div class="section-head"><div><h2>Work queue & approvals</h2><p class="muted">Live task and approval records will appear here after the secured database workflow is implemented.</p></div></div><div class="notice">No live queue is connected yet. This page does not create fake tasks, approvals or agent activity.</div></section>
 <section class="section"><h2>Next implementation stages</h2><ol><li>Secure database schema for agent registry, tasks, reports and approval requests.</li><li>Chairman-only server functions and audit logging with least-privilege access.</li><li>AI provider routing and isolated tool permissions per department.</li><li>Task execution, evidence capture, approval queue and failure handling.</li><li>End-to-end security and workflow tests before launch.</li></ol></section>
 <div class="notice">Separate User Panel: <a href="../account/">Open User Panel ↗</a>. This Admin workspace is not linked into public user navigation.</div>`;
}
async function boot(){
 if(!cfg.url||!cfg.publishableKey){showError("Configuration unavailable","Supabase public client configuration is missing.");return;}
 const client=createClient(cfg.url,cfg.publishableKey);
 const {data:{session},error:sessionError}=await client.auth.getSession();
 if(sessionError||!session){showError("Sign-in required",sessionError?.message||"No active authenticated session.");return;}
 const {error}=await client.rpc("owner_admin_snapshot");
 if(error){showError(/MFA|AAL2|authenticator/i.test(error.message||"")?"Authenticator verification required":"Chairman access denied",error.message);return;}
 render();
}
boot().catch(error=>showError("Unable to load AI Organization",error?.message||"Unexpected error"));
