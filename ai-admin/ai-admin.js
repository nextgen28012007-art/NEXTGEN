import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const cfg = window.NEXTGEN_AI_ADMIN_CONFIG || {};
const app = document.querySelector("#app");
const toast = document.querySelector("#toast");
let supabase;
let snapshot = null;

const roleIcons = {
  ceo:"🧭", general_manager:"🏢", project_manager:"📋", department_manager:"🗂️",
  designer:"🎨", developer:"💻", tester:"🧪", marketing:"📣", support:"🎧",
  hr:"👥", security:"🛡️", finance:"📊"
};

function show(html){app.innerHTML=html}
function notify(message){toast.textContent=message;toast.classList.add("show");setTimeout(()=>toast.classList.remove("show"),2600)}
function esc(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function date(value){return value?new Date(value).toLocaleString():"—"}
function statusPill(value){return '<span class="pill">'+esc(String(value||"planned").replaceAll("_"," "))+'</span>'}

function showLogin(){
  show('<section class="auth panel"><span class="eyebrow">CHAIRMAN ACCESS</span><h1>Secure sign-in required</h1><p>Sign in using the NEXTGEN secure authentication flow. After signing in, return to this Chairman console; it will verify Chairman/Owner permission and verified MFA before showing privileged controls.</p><a class="link-button" href="../account/auth.html">Continue to secure sign-in →</a><p class="muted">After signing in, open this AI Admin page again. This console is separate from the public User Panel.</p></section>');
}

function renderConsole(data){
  snapshot=data||{};
  const agents=snapshot.agents||[], tasks=snapshot.tasks||[], approvals=snapshot.approvals||[], reports=snapshot.reports||[], counts=snapshot.counts||{};
  const agentOptions=agents.map(a=>'<option value="'+esc(a.agent_key)+'">'+esc(a.display_name)+'</option>').join("");
  show(`
    <header class="topbar"><div class="brand">NEXTGEN</div><div class="chairman-chip">♛ CHAIRMAN OFFICE</div></header>
    <section class="hero">
      <span class="eyebrow">AI CORPORATE MANAGEMENT</span><h1>Chairman Control Center</h1>
      <p>You are the sole human Chairman. AI executives and managers can prepare work and recommendations, but major decisions remain under your authority.</p>
      <div class="status-row"><span class="status">Owner + MFA verified</span><span class="status pending">AI execution runtime not connected</span><span class="status pending">No autonomous actions enabled</span></div>
    </section>
    <section class="grid metrics">
      <article class="tile"><div class="muted">AI roles</div><h2>${esc(counts.agents??agents.length)}</h2><div class="muted">Configured in registry</div></article>
      <article class="tile"><div class="muted">Active AI agents</div><h2>${esc(counts.active_agents??0)}</h2><div class="muted">None until runtime setup</div></article>
      <article class="tile"><div class="muted">Open tasks</div><h2>${esc(counts.open_tasks??0)}</h2><div class="muted">Stored in database</div></article>
      <article class="tile"><div class="muted">Pending approvals</div><h2>${esc(counts.pending_approvals??0)}</h2><div class="muted">Chairman decision required</div></article>
    </section>

    <section class="section">
      <div class="section-head"><div><h2>AI Executive & Department Team</h2><div class="muted">AI roles are registered; agent execution is not yet activated.</div></div></div>
      <div class="grid">${agents.map(a=>`<article class="tile"><div class="tile-head"><div class="tile-icon">${roleIcons[a.agent_key]||"🤖"}</div><div><h3>${esc(a.display_name)}</h3><div class="role">${esc(a.role_title)}</div></div></div><p class="muted">${esc(a.description)}</p>${statusPill(a.status)}<div class="role">Reports to: ${esc(agents.find(x=>x.agent_key===a.reports_to)?.display_name||"Chairman")}</div><div class="actions"><button class="secondary" data-agent-status="${esc(a.agent_key)}" data-next-status="${a.status==="active"?"paused":"active"}">${a.status==="active"?"Pause role":"Activate role"}</button></div></article>`).join("")}</div>
    </section>

    <section class="section panel">
      <div class="panel-title"><div><h2>Assign work to an AI role</h2><div class="muted">Tasks are safely queued only. They will not execute until an AI runtime is configured.</div></div><span class="pill">Chairman only</span></div>
      <form id="task-form" class="task-form">
        <label for="agent">Responsible AI role</label><select id="agent" required>${agentOptions}</select>
        <label for="task-title">Task title</label><input id="task-title" maxlength="180" minlength="3" required placeholder="Example: Prepare the next release plan">
        <label for="task-description">Instructions</label><textarea id="task-description" maxlength="6000" rows="3" placeholder="Describe expected outcome and constraints"></textarea>
        <label for="priority">Priority</label><select id="priority"><option value="normal">Normal</option><option value="low">Low</option><option value="high">High</option><option value="urgent">Urgent</option></select>
        <div class="actions"><button id="create-task" type="submit">Create queued task</button></div>
      </form>
    </section>

    <section class="section panel">
      <div class="panel-title"><div><h2>Task Board</h2><div class="muted">Latest 30 assigned tasks.</div></div><span class="pill">${tasks.length} shown</span></div>
      <div class="stack-list">${tasks.length?tasks.map(t=>`<article class="list-row"><div class="panel-title"><strong>${esc(t.title)}</strong>${statusPill(t.status)}</div><p class="muted">${esc(t.agent_name)} · ${esc(t.priority)} · ${date(t.created_at)}</p><p>${esc(t.description)}</p>${t.result_summary?`<div class="empty">${esc(t.result_summary)}</div>`:""}${t.status==="queued"&&agents.find(a=>a.agent_key===t.agent_key)?.status==="active"?`<div class="actions"><button data-run-task="${esc(t.id)}">Run AI draft</button></div>`:""}</article>`).join(""):'<div class="empty">No tasks yet. Create a task above; it will remain queued until an AI runtime is connected.</div>'}</div>
    </section>

    <section class="section panel">
      <div class="panel-title"><div><h2>Chairman Approval Center</h2><div class="muted">Major actions require your explicit decision.</div></div><span class="pill">${approvals.filter(x=>x.status==="pending").length} pending</span></div>
      <div class="stack-list">${approvals.length?approvals.map(p=>`<article class="list-row"><div class="panel-title"><strong>${esc(p.title)}</strong>${statusPill(p.status)}</div><p class="muted">${esc(p.agent_name||"AI system")} · ${esc(p.risk_level)} risk · ${date(p.requested_at)}</p><p>${esc(p.summary)}</p>${p.status==="pending"?`<div class="actions"><button data-approval="${esc(p.id)}" data-decision="approved">Approve request</button><button class="secondary" data-approval="${esc(p.id)}" data-decision="rejected">Reject request</button></div>`:""}${p.decision_note?`<p class="muted">Chairman note: ${esc(p.decision_note)}</p>`:""}</article>`).join(""):'<div class="empty">No approval requests. AI runtime is not yet connected, so no agent can submit actions at this stage.</div>'}</div>
    </section>

    <section class="section panel">
      <div class="panel-title"><div><h2>AI Executive Reports</h2><div class="muted">CEO and department reports will appear here.</div></div><span class="pill">${reports.length} reports</span></div>
      <div class="stack-list">${reports.length?reports.map(r=>`<article class="list-row"><strong>${esc(r.title)}</strong><p class="muted">${esc(r.agent_name)} · ${esc(r.report_type)} · ${date(r.created_at)}</p><p class="report-body">${esc(r.body)}</p></article>`).join(""):'<div class="empty">No AI reports yet. Report generation will activate after the server-side AI runtime is configured.</div>'}</div>
    </section>

    <section class="section panel authority">
      <div class="eyebrow">CHAIRMAN AUTHORITY POLICY</div><h2>Large decisions stay with you</h2>
      <p>Strategy, budgets, hiring or removal, contracts, sensitive security changes, production deployment and other high-impact actions must wait for your approval. An approval record authorizes consideration only; it does not itself execute an external action.</p>
    </section>
    <section class="section"><div class="actions"><button class="secondary" id="refresh">Refresh dashboard</button><button id="signout">Sign out</button></div></section>
    <footer class="footer">NEXTGEN · Chairman AI Management · Private Owner console</footer>
  `);

  document.querySelector("#refresh").addEventListener("click",loadOwner);
  document.querySelector("#signout").addEventListener("click",async()=>{await supabase.auth.signOut();showLogin()});
  document.querySelector("#task-form").addEventListener("submit",createTask);
  document.querySelectorAll("[data-approval]").forEach(button=>button.addEventListener("click",()=>decideApproval(button.dataset.approval,button.dataset.decision)));
  document.querySelectorAll("[data-agent-status]").forEach(button=>button.addEventListener("click",()=>setAgentStatus(button.dataset.agentStatus,button.dataset.nextStatus)));
  document.querySelectorAll("[data-run-task]").forEach(button=>button.addEventListener("click",()=>runTask(button.dataset.runTask,button)));
}


async function setAgentStatus(agentKey,nextStatus){
  const action=nextStatus==="active"?"activate":"pause";
  if(!window.confirm(`Are you sure you want to ${action} this AI role? Activation only enables draft generation; it does not grant external-action permissions.`))return;
  const {data,error}=await supabase.rpc("chairman_ai_set_agent_status",{p_agent_key:agentKey,p_status:nextStatus});
  if(error){notify("Agent status not changed: "+error.message);return}
  if(!data){notify("Agent role was not found.");return}
  notify("AI role status updated.");
  await loadOwner();
}

async function runTask(taskId,button){
  if(!window.confirm("Run this task as a text-only AI draft? This may use the configured AI provider quota. No code will be changed and no external action will be taken."))return;
  button.disabled=true;
  const {data,error}=await supabase.functions.invoke("chairman-ai-runner",{body:{task_id:taskId}});
  button.disabled=false;
  if(error){notify("AI runner unavailable: "+error.message);return}
  if(data?.error){notify(data.error);return}
  notify("AI draft generated and saved.");
  await loadOwner();
}

async function createTask(event){
  event.preventDefault();
  const button=document.querySelector("#create-task");button.disabled=true;
  const {data,error}=await supabase.rpc("chairman_ai_create_task",{
    p_agent_key:document.querySelector("#agent").value,
    p_title:document.querySelector("#task-title").value.trim(),
    p_description:document.querySelector("#task-description").value.trim(),
    p_priority:document.querySelector("#priority").value
  });
  button.disabled=false;
  if(error){notify("Task not saved: "+error.message);return}
  notify("Task saved in the Chairman queue.");
  await loadOwner();
}

async function decideApproval(id,decision){
  const note=window.prompt(decision==="approved"?"Optional Chairman approval note:":"Reason for rejecting this request:");
  if(note===null)return;
  const {data,error}=await supabase.rpc("chairman_ai_decide_approval",{p_approval_id:id,p_decision:decision,p_note:note});
  if(error){notify("Decision not saved: "+error.message);return}
  if(!data){notify("This request is no longer pending.");return}
  notify("Chairman decision recorded.");
  await loadOwner();
}

async function loadOwner(){
  const {data:{session}}=await supabase.auth.getSession();
  if(!session){showLogin();return}
  show('<section class="loading-card"><span class="eyebrow">PRIVILEGED ACCESS CHECK</span><h1>Verifying Chairman authority…</h1><p>Checking active Owner assignment and verified MFA with the database.</p></section>');
  const {data,error}=await supabase.rpc("chairman_ai_console_snapshot");
  if(error){
    show(`<section class="auth panel"><span class="eyebrow">ACCESS CONTROL</span><h1>Chairman access not verified</h1><p class="notice error">${esc(error.message)}</p><p>Only the active Owner account with verified MFA can open this console. Sign in through the secure NEXTGEN flow, complete authenticator verification, then reopen this page.</p><div class="actions"><a class="link-button" href="../account/auth.html">Secure sign-in</a></div></section>`);
    return;
  }
  renderConsole(data);
}

if(!cfg.url||!cfg.publishableKey){show('<section class="loading-card"><h1>Configuration required</h1><p>Set the public Supabase URL and publishable key in ai-admin/config.js. Never add secret keys to browser code.</p></section>')}
else{
  supabase=createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  loadOwner();
}
