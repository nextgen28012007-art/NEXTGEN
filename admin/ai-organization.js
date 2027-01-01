import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const cfg=window.NEXTGEN_SUPABASE_CONFIG||{};
const root=document.querySelector("#aiOrgApp");
const escapeHtml=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const agents=[
  {code:"ceo",role:"CEO",name:"AI Chief Executive",scope:"Organization strategy, priorities and executive reporting",icon:"♛"},
  {code:"project_manager",role:"Project Manager",name:"AI Project Manager",scope:"Milestones, task breakdown, blockers and delivery tracking",icon:"▦"},
  {code:"designer",role:"Designer",name:"AI Design Lead",scope:"Product design proposals, accessibility and design consistency",icon:"✧"},
  {code:"developer",role:"Developer",name:"AI Engineering Lead",scope:"Code proposals, implementation plans and secure architecture",icon:"⌘"},
  {code:"qa",role:"Tester / QA",name:"AI Quality Lead",scope:"Test plans, regression checks and release-readiness evidence",icon:"✓"},
  {code:"marketing",role:"Marketing",name:"AI Marketing Lead",scope:"Campaign plans, content drafts and performance summaries",icon:"↗"},
  {code:"support",role:"Support",name:"AI Support Lead",scope:"Support triage, knowledge drafts and escalation summaries",icon:"◉"}
];
let client=null;

function showError(title,message){
 root.innerHTML='<section class="auth"><div class="card"><span class="eyebrow">CHAIRMAN ACCESS GATE</span><h1>'+escapeHtml(title)+'</h1><p class="error">'+escapeHtml(message)+'</p><p class="muted">Only the authenticated Chairman account with verified authenticator assurance can access this workspace.</p><a href="../account/auth.html?next=owner-admin">Return to secure sign-in →</a><p><a href="index.html">Owner Dashboard</a></p></div></section>';
}

function render(){
 root.innerHTML=
 '<header class="top"><a class="brand" href="index.html"><strong>NEXTGEN · CHAIRMAN</strong></a><nav><a href="index.html">Owner Dashboard</a><a href="ai-organization.html" aria-current="page">AI Organization</a><a href="roles.html">Role Management</a><a href="community-moderation.html">Moderation</a></nav></header>'+
 '<section class="hero"><div><span class="eyebrow">CHAIRMAN-ONLY CONTROL CENTER</span><h1>AI Organization</h1><p>One human Chairman. Seven specialized AI departments. Every consequential action remains under your control.</p><span class="tag">OWNER VERIFIED · MFA CHECK PASSED</span></div><div class="orb" aria-hidden="true">♛</div></section>'+
 '<section class="notice"><strong>Provider policy:</strong> OpenAI is tried first on every request. If it is unavailable, Gemini is used automatically. When OpenAI becomes available again, the next request returns to OpenAI. API keys remain server-side.</section>'+
 '<section class="section"><div class="section-head"><div><h2>Executive structure</h2><p class="muted">All departments report to the Chairman. AI roles do not receive independent Owner privileges.</p></div><span class="tag">7 AI DEPARTMENTS</span></div>'+
 '<div class="grid ai-agent-grid">'+agents.map(a=>'<article class="card ai-agent"><div class="ai-agent-icon" aria-hidden="true">'+a.icon+'</div><small>AI DEPARTMENT</small><h3>'+escapeHtml(a.name)+'</h3><p>'+escapeHtml(a.scope)+'</p><span class="status">Chairman-controlled · draft and advisory work</span></article>').join("")+'</div></section>'+
 '<section class="section"><div class="section-head"><div><h2>Assign work to an AI department</h2><p class="muted">The selected department prepares a report. It cannot deploy code, change user data, publish content or make payments.</p></div></div>'+
 '<form id="aiOrgTaskForm" class="class-form"><div class="field"><label for="aiOrgDepartment">AI department</label><select id="aiOrgDepartment" required>'+agents.map(a=>'<option value="'+a.code+'">'+escapeHtml(a.role)+' — '+escapeHtml(a.name)+'</option>').join("")+'</select></div>'+
 '<div class="field"><label for="aiOrgPrompt">Task or instruction</label><textarea id="aiOrgPrompt" maxlength="6000" rows="5" required placeholder="Describe the work you want this department to prepare…"></textarea></div>'+
 '<div class="toolbar"><button id="aiOrgRun" type="submit">Start AI work</button></div><p class="muted">Maximum 6,000 characters. The task and report are stored in the Chairman-only work history.</p></form>'+
 '<div id="aiOrgResult" class="notice" hidden></div></section>'+
 '<section class="section"><div class="section-head"><div><h2>Work queue & reports</h2><p class="muted">Recent AI work recorded for the authenticated Chairman.</p></div><button id="aiOrgRefresh" class="secondary" type="button">Refresh</button></div><div id="aiOrgQueue" class="notice">Loading Chairman work history…</div></section>'+
 '<section class="section"><h2>Chairman approval policy</h2><p class="muted">AI departments can prepare and recommend; the Chairman retains all authority.</p><div class="table-wrap"><table><thead><tr><th>Action class</th><th>AI permission</th><th>Chairman control</th></tr></thead><tbody>'+
 '<tr><td>Research, summaries and recommendations</td><td>Prepare independently</td><td>Review reports</td></tr>'+
 '<tr><td>Drafts, plans and test proposals</td><td>Prepare in workspace</td><td>Approve before external use</td></tr>'+
 '<tr><td>Code changes and database migrations</td><td>Propose only; no repository tools</td><td>Review, test and authorize merge</td></tr>'+
 '<tr><td>User data, roles and security settings</td><td>No access or independent privilege escalation</td><td>Explicit approval plus server-side authorization</td></tr>'+
 '<tr><td>Payments, public communications and production release</td><td>Never execute autonomously</td><td>Explicit Chairman approval required</td></tr>'+
 '</tbody></table></div></section>'+
 '<div class="notice">This workspace is separate from the public User Panel. No User Panel navigation is included here.</div>';

 const form=document.querySelector("#aiOrgTaskForm");
 const button=document.querySelector("#aiOrgRun");
 const result=document.querySelector("#aiOrgResult");
 const queue=document.querySelector("#aiOrgQueue");
 async function invoke(body){
   const response=await client.functions.invoke("nextgen-admin-ai",{body:body});
   if(response.error||!response.data) throw new Error(response.data?.error||response.error?.message||"AI request failed.");
   if(response.data.error) throw new Error(response.data.error);
   return response.data;
 }
 async function loadRuns(){
   queue.textContent="Loading Chairman work history…";
   try{
     const data=await invoke({action:"list"});
     if(!data.runs?.length){queue.textContent="No AI work has been recorded yet.";return;}
     queue.replaceChildren();
     data.runs.forEach(run=>{
       const article=document.createElement("article");
       article.className="card";
       const heading=document.createElement("h3");
       const dept=agents.find(a=>a.code===run.department_code);
       heading.textContent=(dept?dept.role:run.department_code)+" · "+run.status;
       const prompt=document.createElement("p");
       prompt.className="muted";
       prompt.textContent=run.task_prompt;
       const meta=document.createElement("small");
       meta.textContent=(run.provider||"No provider")+" · "+(run.model||"")+" · "+new Date(run.created_at).toLocaleString();
       article.append(heading,prompt,meta);
       if(run.result_text){
         const output=document.createElement("p");
         output.style.whiteSpace="pre-wrap";
         output.textContent=run.result_text;
         article.append(output);
       }
       if(run.status==="failed"){
         const failed=document.createElement("p");
         failed.className="error";
         failed.textContent="This work did not complete. You can submit it again.";
         article.append(failed);
       }
       queue.append(article);
     });
   }catch(error){queue.textContent=error.message||"Work history could not be loaded.";}
 }
 form.addEventListener("submit",async event=>{
   event.preventDefault();
   const prompt=document.querySelector("#aiOrgPrompt").value.trim();
   if(!prompt)return;
   button.disabled=true;
   button.textContent="Working…";
   result.hidden=false;
   result.textContent="The selected AI department is preparing its report…";
   try{
     const data=await invoke({action:"run",department:document.querySelector("#aiOrgDepartment").value,prompt:prompt});
     result.textContent="Completed using "+data.provider+" ("+data.model+").\n\n"+data.answer;
     document.querySelector("#aiOrgPrompt").value="";
     await loadRuns();
   }catch(error){
     result.textContent=error.message||"The AI task could not be completed.";
     await loadRuns();
   }finally{
     button.disabled=false;
     button.textContent="Start AI work";
   }
 });
 document.querySelector("#aiOrgRefresh").addEventListener("click",loadRuns);
 loadRuns();
}

async function boot(){
 if(!cfg.url||!cfg.publishableKey){showError("Configuration unavailable","Supabase public client configuration is missing.");return;}
 client=createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 const {data:{session},error:sessionError}=await client.auth.getSession();
 if(sessionError||!session){showError("Sign-in required",sessionError?.message||"No active authenticated session.");return;}
 const {error}=await client.rpc("owner_admin_snapshot");
 if(error){showError(/MFA|AAL2|authenticator/i.test(error.message||"")?"Authenticator verification required":"Chairman access denied",error.message);return;}
 render();
}
boot().catch(error=>showError("Unable to load AI Organization",error?.message||"Unexpected error"));
