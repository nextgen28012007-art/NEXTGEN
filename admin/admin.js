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
  app.innerHTML = `<section class="auth"><div class="card"><span class="eyebrow">SECURE OWNER ACCESS</span><h1>Sign in securely</h1><p>Use the shared NEXTGEN sign-in flow. Authenticator verification is handled before privileged access is granted.</p><a class="primary" href="../account/auth.html?next=owner-admin">Continue to secure sign in →</a><p class="muted">User Panel remains separate: <a href="../account/">Open User Panel</a></p></div></section>`;
}
function renderDashboard(data) {
  const s = data.stats || {};
  app.innerHTML = `
    <header class="top"><a class="brand" href="../index.html"><img class="brand-logo" src="../assets/brand/nextgen-logo.svg" alt="NEXTGEN — AI · Tools · More"></a><nav><a href="index.html">Owner Dashboard</a><a href="ai-organization.html">AI Organization</a><a href="roles.html">Role Management</a><a href="account-requests.html">Account Requests</a><a href="payment-requests.html">Payment Review</a><a href="#educationClasses">Education Classes</a><a href="community-moderation.html">Community Moderation</a><a href="../account/">User Panel ↗</a><button id="signOut" class="secondary">Sign out</button></nav></header>
    <section class="hero"><div><span class="eyebrow">OWNER CONTROL CENTER</span><h1>Welcome, Owner</h1><p>Platform overview, user access and security activity. This console is separate from the User Panel.</p><span class="tag">OWNER VERIFIED · LIVE DATABASE</span></div><div class="orb">♛</div></section>
    <section class="section live-presence" aria-labelledby="presenceTitle">
      <div class="section-head"><div><h2 id="presenceTitle">Live User Analytics</h2><p class="muted">Unique signed-in users active within the last 90 seconds. Updates every 15 seconds.</p></div><span id="presenceUpdated" class="status">Waiting for live data…</span></div>
      <div class="grid presence-grid">
        <article class="card"><small>Website Active Users</small><div class="metric" id="presenceWeb">—</div></article>
        <article class="card"><small>Android App Active Users</small><div class="metric" id="presenceAndroid">—</div></article>
        <article class="card"><small>Total Unique Active Users</small><div class="metric" id="presenceTotal">—</div></article>
      </div>
      <p id="presenceStatus" class="muted" role="status" aria-live="polite">Live presence is loading…</p>
    </section>
    <div class="grid">
      <article class="card"><small>Total accounts</small><div class="metric">${esc(s.users ?? 0)}</div></article>
      <article class="card"><small>Verified accounts</small><div class="metric">${esc(s.verified_users ?? 0)}</div></article>
      <article class="card"><small>Active role assignments</small><div class="metric">${esc(s.active_roles ?? 0)}</div></article>
      <article class="card"><small>Business workspaces</small><div class="metric">${esc(s.business_workspaces ?? 0)}</div></article>
    </div>
    <section class="section"><div class="section-head"><div><h2>Account directory</h2><p class="muted">Latest 100 accounts. Email is visible only to the authenticated Owner.</p></div><a href="roles.html">Manage roles and permissions →</a></div><div class="table-wrap"><table><thead><tr><th>Account</th><th>Verification</th><th>Roles</th><th>Explicit permissions</th></tr></thead><tbody>${(data.users||[]).map(u=>`<tr><td>${esc(u.display_name||"NEXTGEN Member")}<small>${esc(u.email||"No email")} · ${esc(u.id)}</small></td><td>${u.email_confirmed?'<span class="success">Verified</span>':'<span class="status">Pending</span>'}</td><td><div class="chips">${(u.roles||[]).map(r=>`<span class="chip">${esc(r)}</span>`).join("")||"member (default)"}</div></td><td><div class="chips">${(u.permissions||[]).map(p=>`<span class="chip">${esc(p)}</span>`).join("")||"None"}</div></td></tr>`).join("")||'<tr><td colspan="4">No accounts found.</td></tr>'}</tbody></table></div></section>
    <section class="section"><div class="section-head"><div><h2>Recent security activity</h2><p class="muted">Latest 20 audit events.</p></div></div><div class="table-wrap"><table><thead><tr><th>Action</th><th>Target</th><th>Actor</th><th>Time</th></tr></thead><tbody>${(data.recent_audit||[]).map(a=>`<tr><td>${esc(a.action_code)}</td><td>${esc(a.target_type||"—")}<small>${esc(a.target_id||"")}</small></td><td>${esc(a.actor_user_id||"System/bootstrap")}</td><td>${esc(new Date(a.created_at).toLocaleString())}</td></tr>`).join("")||'<tr><td colspan="4">No audit events.</td></tr>'}</tbody></table></div></section>

    <section class="section" id="educationClasses">
      <div class="section-head"><div><h2>Education · YouTube Classes</h2><p class="muted">Add and manage videos for the student Education page. Only published videos are visible to students.</p></div><a href="../education/#video-classes" target="_blank" rel="noopener noreferrer">Preview student page ↗</a></div>
      <form id="educationClassForm" class="class-form">
        <div class="class-form-grid">
          <div class="field"><label for="classTitle">Class title</label><input id="classTitle" name="title" maxlength="160" required placeholder="e.g. CST 1st Semester · Mathematics 1"></div>
          <div class="field"><label for="classSubject">Subject</label><input id="classSubject" name="subject" maxlength="100" required placeholder="e.g. Mathematics"></div>
          <div class="field"><label for="classSemester">Semester / Level</label><input id="classSemester" name="semester" maxlength="80" placeholder="e.g. Diploma · 1st Semester"></div>
          <div class="field"><label for="classVideoUrl">YouTube video URL</label><input id="classVideoUrl" name="youtube_url" type="url" maxlength="500" required placeholder="https://youtu.be/..."></div>
          <div class="field"><label for="classOrder">Display order</label><input id="classOrder" name="sort_order" type="number" step="1" value="0"></div>
          <div class="field"><label for="classDescription">Description</label><input id="classDescription" name="description" maxlength="2000" placeholder="Short lesson description"></div>
        </div>
        <label class="class-publish"><input id="classPublished" name="is_published" type="checkbox"> Publish for students</label>
        <div class="toolbar"><button id="saveEducationClass" type="submit">Add video class</button><button id="cancelEducationEdit" type="button" class="secondary hidden">Cancel edit</button></div>
        <p class="muted">Accepted links: youtube.com, youtu.be, youtube-nocookie.com. Video links are embedded using YouTube's privacy-enhanced player.</p>
      </form>
      <div id="educationClassStatus" class="notice">Loading saved video classes…</div>
      <div class="table-wrap"><table><thead><tr><th>Class</th><th>Video</th><th>Status</th><th>Actions</th></tr></thead><tbody id="educationClassRows"><tr><td colspan="4">Loading…</td></tr></tbody></table></div>
    </section>

    <div class="notice">Security: role changes are enforced by PostgreSQL RPCs, not by hiding interface controls. The dashboard reads the latest 100 users and 20 audit events. User Panel and Admin Panel are kept separate.</div>`;
  $("#signOut").addEventListener("click", async()=>{await supabase.auth.signOut();session=null;showLogin();});
  bindEducationClassManager();
  startPlatformPresence();
}

let presenceTimer = 0;
async function refreshPlatformPresence() {
  const status = $("#presenceStatus");
  if (!status || document.visibilityState !== "visible") return;
  try {
    const { data, error } = await supabase.functions.invoke("nextgen-presence", { body: { action: "snapshot" } });
    if (error || !data || data.error) throw new Error(data?.error || error?.message || "Live analytics unavailable.");
    $("#presenceWeb").textContent = String(data.website_active_users ?? 0);
    $("#presenceAndroid").textContent = String(data.android_app_active_users ?? 0);
    $("#presenceTotal").textContent = String(data.total_active_users ?? 0);
    $("#presenceUpdated").textContent = "Updated " + new Date(data.sampled_at).toLocaleTimeString();
    status.textContent = "Counting distinct signed-in users with a heartbeat in the last " + data.active_window_seconds + " seconds.";
  } catch (error) {
    status.textContent = error?.message || "Live presence could not be loaded.";
    $("#presenceUpdated").textContent = "Live data unavailable";
  }
}
function startPlatformPresence() {
  if (presenceTimer) window.clearInterval(presenceTimer);
  refreshPlatformPresence();
  presenceTimer = window.setInterval(refreshPlatformPresence, 15000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refreshPlatformPresence();
  });
}

function youtubeVideoId(raw) {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (!["youtube.com","m.youtube.com","youtu.be","youtube-nocookie.com"].includes(host)) return null;
    let id = "";
    if (host === "youtu.be") id = url.pathname.split("/").filter(Boolean)[0] || "";
    else if (url.pathname === "/watch") id = url.searchParams.get("v") || "";
    else id = url.pathname.split("/").filter(Boolean).slice(-1)[0] || "";
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch { return null; }
}
function bindEducationClassManager() {
  const form=$("#educationClassForm"), rows=$("#educationClassRows"), status=$("#educationClassStatus");
  if (!form || !rows || !status) return;
  let classes=[];
  let editingId=null;
  const reset=()=>{form.reset();$("#classOrder").value="0";editingId=null;$("#saveEducationClass").textContent="Add video class";$("#cancelEducationEdit").classList.add("hidden");};
  const load=async()=>{
    status.textContent="Loading saved video classes…";
    const {data,error}=await supabase.from("education_classes").select("*").order("sort_order",{ascending:true}).order("created_at",{ascending:false});
    if(error){status.textContent="Could not load classes: "+error.message;return}
    classes=data||[];status.textContent=classes.length+" video class(es) saved.";render();
  };
  const render=()=>{
    rows.replaceChildren();
    if(!classes.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=4;td.textContent="No video classes added yet.";tr.append(td);rows.append(tr);return}
    classes.forEach(item=>{
      const tr=document.createElement("tr"),name=document.createElement("td"),video=document.createElement("td"),state=document.createElement("td"),actions=document.createElement("td");
      name.textContent=item.title+" · "+item.subject+(item.semester?" · "+item.semester:"");
      const link=document.createElement("a");link.href=item.youtube_url;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Open video ↗";video.append(link);
      state.textContent=item.is_published?"Published":"Draft";
      const edit=document.createElement("button");edit.type="button";edit.textContent="Edit";edit.onclick=()=>{editingId=item.id;form.elements.title.value=item.title;form.elements.subject.value=item.subject;form.elements.semester.value=item.semester||"";form.elements.youtube_url.value=item.youtube_url;form.elements.sort_order.value=item.sort_order;form.elements.description.value=item.description||"";form.elements.is_published.checked=item.is_published;$("#saveEducationClass").textContent="Save changes";$("#cancelEducationEdit").classList.remove("hidden");form.scrollIntoView({behavior:"smooth",block:"center"});};
      const toggle=document.createElement("button");toggle.type="button";toggle.className="secondary";toggle.textContent=item.is_published?"Unpublish":"Publish";toggle.onclick=async()=>{const {error}=await supabase.from("education_classes").update({is_published:!item.is_published}).eq("id",item.id);if(error){notify("Status update failed: "+error.message,"error");return}notify(item.is_published?"Class unpublished.":"Class published.");await load();};
      const del=document.createElement("button");del.type="button";del.className="danger";del.textContent="Delete";del.onclick=async()=>{if(!window.confirm("Delete this video class?"))return;const {error}=await supabase.from("education_classes").delete().eq("id",item.id);if(error){notify("Delete failed: "+error.message,"error");return}notify("Video class deleted.");await load();};
      actions.className="inline-actions";actions.append(edit,toggle,del);tr.append(name,video,state,actions);rows.append(tr);
    });
  };
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const videoUrl=form.elements.youtube_url.value.trim(),videoId=youtubeVideoId(videoUrl);
    if(!videoId){notify("Enter a valid YouTube video URL.","error");return}
    const payload={title:form.elements.title.value.trim(),subject:form.elements.subject.value.trim(),semester:form.elements.semester.value.trim(),description:form.elements.description.value.trim(),youtube_url:videoUrl,video_id:videoId,sort_order:Number(form.elements.sort_order.value)||0,is_published:form.elements.is_published.checked};
    const button=$("#saveEducationClass");button.disabled=true;
    const result=editingId
      ? await supabase.from("education_classes").update(payload).eq("id",editingId)
      : await supabase.from("education_classes").insert({...payload,created_by:session.user.id});
    button.disabled=false;
    if(result.error){notify("Could not save video class: "+result.error.message,"error");return}
    notify(editingId?"Video class updated.":"Video class added.");reset();await load();
  });
  $("#cancelEducationEdit").addEventListener("click",reset);
  load();
}

async function loadOwnerConsole() {
  const {data:{session:current}} = await supabase.auth.getSession();
  session=current;
  if (!session) { showLogin(); return; }
  app.innerHTML='<section class="auth"><div class="card"><h2>Checking Owner access…</h2><p class="muted">Verifying your session and server-side role.</p></div></section>';
  const {data,error} = await supabase.rpc("owner_admin_snapshot");
  if (error) {
    const mfaRequired = /MFA|authenticator|AAL2/i.test(error.message || "");
    app.innerHTML=`<section class="auth"><div class="card"><span class="eyebrow">PRIVILEGED ACCESS CHECK</span><h1>${mfaRequired ? "Authenticator verification required" : "Owner access denied"}</h1><p class="error">${esc(error.message)}</p><p class="muted">${mfaRequired ? "Set up an authenticator in Security, then return through secure sign-in to verify your code." : "Only the active Owner account can open this console."}</p><p><a href="../account/security.html">Open Security settings →</a></p><p><a href="../account/auth.html?next=owner-admin">Verify and continue →</a></p><button id="backLogin">Return to sign in</button></div></section>`;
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
