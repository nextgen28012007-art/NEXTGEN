const cfg=window.NEXTGEN_USER_PANEL_CONFIG||{};const $=s=>document.querySelector(s);const page=document.body.dataset.accountPage;let db,user;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const say=(msg,ok=false)=>{const el=$("#account-status");if(el){el.textContent=msg;el.className="account-status"+(ok?" ok":"");}};
const money=v=>"৳"+Number(v||0).toLocaleString("en-BD",{maximumFractionDigits:0});
function date(v){return v?new Date(v).toLocaleString():"—";}
async function init(){if(!cfg.supabaseUrl||!cfg.supabasePublishableKey)throw new Error("NEXTGEN public configuration is missing.");const{createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.0/+esm");db=createClient(cfg.supabaseUrl,cfg.supabasePublishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});const{data,error}=await db.auth.getSession();if(error)throw error;if(!data.session){location.replace("../auth.html");return;}const{data:verified,error:verifyError}=await db.auth.getUser();if(verifyError||!verified.user){location.replace("../auth.html");return;}const{data:assurance,error:assuranceError}=await db.auth.getAuthenticatorAssuranceLevel();if(assuranceError)throw assuranceError;if(assurance.nextLevel==="aal2"&&assurance.currentLevel!=="aal2"){location.replace("../auth.html");return;}user=verified.user;db.auth.onAuthStateChange((event,session)=>{if(event==="SIGNED_OUT"){location.replace("../auth.html");return;}if(event==="TOKEN_REFRESHED"&&session)user=session.user;});const toggle=$("#account-toggle");if(toggle)toggle.onclick=()=>$("#account-menu").hidden=!$("#account-menu").hidden;const out=$("#sign-out");if(out)out.onclick=async()=>{const{error}=await db.auth.signOut();if(error)throw error;location.replace("../auth.html")};const search=$("#global-search");if(search)search.onsubmit=e=>{e.preventDefault();location.href="../search/?q="+encodeURIComponent(new FormData(e.currentTarget).get("q")||"")};await render();}
async function render(){if(page==="settings")return settings();if(page==="security")return security();if(page==="privacy")return privacy();if(page==="activity")return activity();if(page==="subscription")return subscription();if(page==="payment")return payment();if(page==="help")return help();}
async function settings(){
 const [{data:p,error:pe},{data:n,error:ne}]=await Promise.all([
  db.from("user_profiles").select("display_name,username,preferred_language").eq("id",user.id).maybeSingle(),
  db.from("user_notification_preferences").select("*").eq("user_id",user.id).maybeSingle()
 ]);
 if(pe||ne)throw pe||ne;
 const prefResult=await db.from("user_account_preferences").select("color_mode,high_contrast,reduced_motion,text_scale").eq("user_id",user.id).maybeSingle();
 let preferencesReady=!prefResult.error;
 if(prefResult.error&&prefResult.error.code!=="PGRST205"&&prefResult.error.code!=="42P01")throw prefResult.error;
 $("#settings-email").textContent=user.email||"Not available";
 const f=$("#settings-form"),dirty=$("#settings-dirty"),note=$("#appearance-schema-note");
 if(!preferencesReady){
  if(note){note.hidden=false;note.textContent="Appearance and accessibility settings will become available after the account-preferences migration is applied. Your other settings remain available.";}
  ["color_mode","high_contrast","reduced_motion","text_scale"].forEach(k=>{if(f.elements[k])f.elements[k].disabled=true;});
 }
 const emailForm=$("#email-change-form");
 if(emailForm)emailForm.onsubmit=async e=>{
  e.preventDefault();if(!emailForm.reportValidity())return;
  const b=emailForm.querySelector("button"),next=emailForm.elements.new_email.value.trim().toLowerCase();
  if(!next||next===String(user.email||"").toLowerCase()){say("Enter a different email address.");return;}
  b.disabled=true;say("Requesting email change…");
  try{const{error}=await db.auth.updateUser({email:next},{emailRedirectTo:new URL("../auth.html",location.href).href});if(error)throw error;emailForm.reset();say("Confirmation instructions have been sent. The email changes only after confirmation.",true);}
  catch(err){say(err.message||"Could not request the email change.");}
  finally{b.disabled=false;}
 };
 const defaults={
  display_name:p?.display_name||"",username:p?.username||"",preferred_language:p?.preferred_language||"bn",
  email_product_updates:!!n?.email_product_updates,email_security_alerts:n?.email_security_alerts!==false,in_app_notifications:n?.in_app_notifications!==false,
  color_mode:prefResult.data?.color_mode||"light",high_contrast:!!prefResult.data?.high_contrast,
  reduced_motion:!!prefResult.data?.reduced_motion,text_scale:prefResult.data?.text_scale||"normal"
 };
 function values(){return{
  display_name:f.elements.display_name.value.trim(),username:f.elements.username.value.trim(),preferred_language:f.elements.preferred_language.value,
  email_product_updates:f.elements.email_product_updates.checked,email_security_alerts:f.elements.email_security_alerts.checked,in_app_notifications:f.elements.in_app_notifications.checked,
  color_mode:f.elements.color_mode.value,high_contrast:f.elements.high_contrast.checked,reduced_motion:f.elements.reduced_motion.checked,text_scale:f.elements.text_scale.value
 };}
 function applyPreferences(v){
  const root=document.documentElement;
  root.dataset.ngColorMode=v.color_mode;
  root.dataset.ngHighContrast=String(v.high_contrast);
  root.dataset.ngReducedMotion=String(v.reduced_motion);
  root.dataset.ngTextScale=v.text_scale;
 }
 function fill(v){
  f.elements.display_name.value=v.display_name;f.elements.username.value=v.username;f.elements.preferred_language.value=v.preferred_language;
  f.elements.email_product_updates.checked=v.email_product_updates;f.elements.email_security_alerts.checked=v.email_security_alerts;f.elements.in_app_notifications.checked=v.in_app_notifications;
  f.elements.color_mode.value=v.color_mode;f.elements.high_contrast.checked=v.high_contrast;f.elements.reduced_motion.checked=v.reduced_motion;f.elements.text_scale.value=v.text_scale;
  dirty.textContent="";
 }
 function changed(){const v=values();const has=Object.keys(defaults).some(k=>v[k]!==defaults[k]);dirty.textContent=has?"You have unsaved changes.":"All changes are saved.";dirty.className="account-muted"+(has?" account-dirty":"");}
 fill(defaults);applyPreferences(defaults);
 f.addEventListener("input",changed);f.addEventListener("change",changed);
 f.onreset=()=>setTimeout(()=>{fill(defaults);applyPreferences(defaults);say("Changes discarded.",true)},0);
 f.onsubmit=async e=>{
  e.preventDefault();if(!f.reportValidity())return;const v=values();
  if(v.display_name.length<1||v.display_name.length>80){say("Display name must contain 1–80 characters.");return;}
  if(v.username&&!/^[A-Za-z0-9_]{3,30}$/.test(v.username)){say("Username must be 3–30 letters, numbers or underscores.");return;}
  const b=f.querySelector('button[type="submit"]');b.disabled=true;say("Saving settings…");
  try{
   const profile=await db.from("user_profiles").update({display_name:v.display_name,username:v.username||null,preferred_language:v.preferred_language,updated_at:new Date().toISOString()}).eq("id",user.id);
   if(profile.error)throw profile.error;
   const prefs=await db.from("user_notification_preferences").upsert({user_id:user.id,email_product_updates:v.email_product_updates,email_security_alerts:v.email_security_alerts,in_app_notifications:v.in_app_notifications,updated_at:new Date().toISOString()},{onConflict:"user_id"});
   if(prefs.error)throw prefs.error;
   if(preferencesReady){
    const appearance=await db.from("user_account_preferences").upsert({user_id:user.id,color_mode:v.color_mode,high_contrast:v.high_contrast,reduced_motion:v.reduced_motion,text_scale:v.text_scale,updated_at:new Date().toISOString()},{onConflict:"user_id"});
    if(appearance.error)throw appearance.error;
   }
   Object.assign(defaults,v);dirty.textContent="All changes are saved.";dirty.className="account-muted";applyPreferences(v);say("Settings saved successfully.",true);
  }catch(err){say(err.message||"Settings could not be saved. Your entered values are still here.");}
  finally{b.disabled=false;}
 };
}
async function security(){
 const recovery=$("#recovery-form");recovery.elements.email.value=user.email||"";
 recovery.onsubmit=async e=>{e.preventDefault();const b=recovery.querySelector("button");b.disabled=true;say("Sending recovery email…");try{const redirectTo=new URL("../auth.html",location.href).href;const{error}=await db.auth.resetPasswordForEmail(user.email,{redirectTo});if(error)throw error;say("If the address is eligible, a password recovery email has been sent.",true);}catch(err){say(err.message||"Could not request password recovery.");}finally{b.disabled=false;}};
 const panel=$("#mfa-enroll-panel"),enroll=$("#mfa-enroll"),verifyForm=$("#mfa-verify-form"),qr=$("#mfa-qr"),secret=$("#mfa-secret"),factorsBox=$("#mfa-factors"),sessionList=$("#session-list");
 let pendingFactor=null,pendingChallenge=null;
 const mfa=db.auth.mfa;
 async function refreshFactors(){
  const{data,error}=await mfa.listFactors();if(error)throw error;
  const verified=(data?.totp||[]).filter(x=>x.status==="verified"),all=data?.all||[];
  $("#mfa-state").textContent=verified.length?verified.length+" verified authenticator factor(s) are active.":"No verified authenticator app is active.";
  factorsBox.replaceChildren();
  for(const factor of all){
   const row=document.createElement("div");row.className="account-item mfa-factor";
   const label=document.createElement("span");label.textContent=(factor.friendly_name||"Authenticator")+" · "+factor.status;row.append(label);
   if(factor.status==="verified"){const button=document.createElement("button");button.type="button";button.textContent="Remove";button.addEventListener("click",()=>removeFactor(factor.id));row.append(button);}
   factorsBox.append(row);
  }
  enroll.hidden=verified.length>0;enroll.disabled=!!pendingFactor;
 }
 function deviceName(ua){
  const s=String(ua||"Unknown browser/device");
  const os=/Android/i.test(s)?"Android":/iPhone|iPad|iPod/i.test(s)?"iOS":/Windows/i.test(s)?"Windows":/Mac OS/i.test(s)?"macOS":/Linux/i.test(s)?"Linux":"Unknown OS";
  const browser=/Edg\//i.test(s)?"Edge":/Firefox\//i.test(s)?"Firefox":/Chrome\//i.test(s)?"Chrome":/Safari\//i.test(s)?"Safari":"Browser";
  return os+" · "+browser;
 }
 async function refreshSessions(){
  sessionList.replaceChildren();const loading=document.createElement("p");loading.className="account-muted";loading.textContent="Loading signed-in devices…";sessionList.append(loading);
  const{data,error}=await db.rpc("get_my_auth_sessions");
  sessionList.replaceChildren();
  if(error){const msg=document.createElement("p");msg.className="account-muted";msg.textContent="Session inventory is unavailable until the account-security migration is applied. You can still sign out other devices.";sessionList.append(msg);return;}
  if(!data?.length){const msg=document.createElement("p");msg.className="account-muted";msg.textContent="No active sessions were returned.";sessionList.append(msg);return;}
  for(const session of data){
   const row=document.createElement("article");row.className="account-item session-device"+(session.is_current?" session-current":"");
   const info=document.createElement("div"),name=document.createElement("strong"),meta=document.createElement("small"),ip=document.createElement("small");
   name.textContent=deviceName(session.user_agent)+(session.is_current?" · This device":"");
   meta.textContent="Last activity: "+date(session.last_activity_at||session.refreshed_at||session.updated_at)+" · Assurance: "+String(session.assurance_level||"unknown").toUpperCase();
   ip.textContent="IP: "+(session.ip_address||"Not reported");
   info.append(name,meta,ip);row.append(info);
   const tag=document.createElement("span");tag.className="account-muted";tag.textContent=session.is_current?"Current session":"Active";row.append(tag);sessionList.append(row);
  }
 }
 async function startEnroll(){
  enroll.disabled=true;say("Preparing authenticator setup…");
  try{
   const{data,error}=await mfa.enroll({factorType:"totp",friendlyName:"NEXTGEN Authenticator"});if(error)throw error;
   pendingFactor=data.id;const svg=data.totp?.qr_code||"";if(!svg.startsWith("<svg"))throw new Error("Authenticator QR code was not returned.");
   qr.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);secret.value=data.totp.secret;panel.hidden=false;
   const{data:challenge,error:ce}=await mfa.challenge({factorId:pendingFactor});if(ce)throw ce;pendingChallenge=challenge.id;
   say("Scan the QR code, then enter the current authenticator code.");
  }catch(err){say(err.message||"Could not start authenticator setup.");if(pendingFactor){try{await mfa.unenroll({factorId:pendingFactor});}catch{}pendingFactor=null;panel.hidden=true;}enroll.disabled=false;}
 }
 async function cancelEnroll(){
  if(pendingFactor){try{await mfa.unenroll({factorId:pendingFactor});}catch(err){say(err.message||"Could not cancel the pending factor.");return;}}
  pendingFactor=null;pendingChallenge=null;panel.hidden=true;qr.removeAttribute("src");secret.value="";enroll.disabled=false;say("Authenticator setup cancelled.",true);await refreshFactors();
 }
 verifyForm.onsubmit=async e=>{
  e.preventDefault();if(!pendingFactor||!pendingChallenge)return;
  const code=verifyForm.elements.code.value.trim();if(!/^\d{6,8}$/.test(code)){say("Enter the current code shown by your authenticator app.");return;}
  const b=verifyForm.querySelector('button[type="submit"]');b.disabled=true;say("Verifying authenticator…");
  try{const{error}=await mfa.verify({factorId:pendingFactor,challengeId:pendingChallenge,code});if(error)throw error;pendingFactor=null;pendingChallenge=null;panel.hidden=true;qr.removeAttribute("src");secret.value="";verifyForm.reset();await db.auth.refreshSession();say("Authenticator enabled and verified. AAL2 protection is active for your session.",true);await refreshFactors();await refreshSessions();}
  catch(err){say(err.message||"Code verification failed. Try the current code again.");}
  finally{b.disabled=false;}
 };
 async function removeFactor(id){
  if(!confirm("Remove this authenticator from your account? This lowers sign-in protection."))return;
  say("Verifying before removal…");
  try{
   const{data:challenge,error:ce}=await mfa.challenge({factorId:id});if(ce)throw ce;
   const code=prompt("Enter the current code from this authenticator to confirm removal:");if(code===null)return;
   if(!/^\d{6,8}$/.test(code.trim()))throw new Error("A valid current authenticator code is required.");
   const{error:ve}=await mfa.verify({factorId:id,challengeId:challenge.id,code:code.trim()});if(ve)throw ve;
   const{error:ue}=await mfa.unenroll({factorId:id});if(ue)throw ue;
   await db.auth.refreshSession();say("Authenticator removed.",true);await refreshFactors();await refreshSessions();
  }catch(err){say(err.message||"Could not remove authenticator.");}
 }
 $("#mfa-enroll").onclick=startEnroll;$("#mfa-cancel").onclick=cancelEnroll;
 $("#refresh-sessions").onclick=()=>refreshSessions().catch(err=>say(err.message||"Could not refresh sessions."));
 $("#signout-others").onclick=async()=>{
  if(!confirm("Sign out all other devices and browsers? This device will stay signed in."))return;
  const b=$("#signout-others");b.disabled=true;say("Ending other sessions…");
  try{const{error}=await db.auth.signOut({scope:"others"});if(error)throw error;say("Other refresh-token sessions were revoked. Their existing access tokens may remain valid until they expire.",true);await refreshSessions();}
  catch(err){say(err.message||"Could not sign out other devices.");}
  finally{b.disabled=false;}
 };
 const{data:sessionData,error:sessionError}=await db.auth.getSession();if(sessionError)throw sessionError;
 const{data:assurance,error:assuranceError}=await db.auth.getAuthenticatorAssuranceLevel();if(assuranceError)throw assuranceError;
 $("#current-session").textContent="Signed in as "+(user.email||"your NEXTGEN account")+". Last sign-in: "+(user.last_sign_in_at?new Date(user.last_sign_in_at).toLocaleString():"not provided by Auth")+". Current assurance: "+String(assurance.currentLevel||"unknown").toUpperCase()+".";
 await Promise.all([refreshFactors(),refreshSessions()]);
}
async function privacy(){
 const f=$("#privacy-form");
 const {data:base,error:baseError}=await db.from("user_privacy_preferences").select("profile_discoverable,allow_product_personalization").eq("user_id",user.id).maybeSingle();
 if(baseError)throw baseError;
 f.elements.profile_discoverable.checked=!!base?.profile_discoverable;
 f.elements.allow_product_personalization.checked=!!base?.allow_product_personalization;

 const visibilityFields=[
  ["profile_visibility","Entire profile"],
  ["bio_visibility","Biography"],
  ["avatar_visibility","Profile photo"],
  ["cover_visibility","Cover photo"],
  ["posts_visibility","Posts"],
  ["photos_visibility","Photos"],
  ["friends_list_visibility","Friends list"]
 ];
 const visibilityLabels={public:"Everyone",friends:"Friends only",private:"Only me"};
 const visibilitySection=document.createElement("section");
 visibilitySection.className="account-panel";
 visibilitySection.innerHTML='<h2>Profile visibility</h2><p class="account-muted">Choose who can see each part of your profile. “Friends only” applies to accepted NEXTGEN friends. Your entire profile setting also limits access to the individual fields.</p><form id="profile-visibility-form" class="account-form"></form><p id="profile-visibility-note" class="account-muted"></p>';
 f.closest(".account-panel").after(visibilitySection);
 const vf=visibilitySection.querySelector("#profile-visibility-form");
 for(const [name,label] of visibilityFields){
  const wrap=document.createElement("label");wrap.className="account-field";
  const title=document.createElement("span");title.textContent=label;
  const select=document.createElement("select");select.name=name;
  for(const [value,text] of Object.entries(visibilityLabels)){const option=document.createElement("option");option.value=value;option.textContent=text;select.append(option);}
  wrap.append(title,select);vf.append(wrap);
 }
 const audienceWrap=document.createElement("label");audienceWrap.className="account-field";
 const audienceTitle=document.createElement("span");audienceTitle.textContent="Default audience for new posts";
 const audienceSelect=document.createElement("select");audienceSelect.name="default_post_audience";
 for(const [value,text] of Object.entries({public:"Everyone",friends:"Friends only",only_me:"Only me"})){const option=document.createElement("option");option.value=value;option.textContent=text;audienceSelect.append(option);}
 audienceWrap.append(audienceTitle,audienceSelect);vf.append(audienceWrap);
 const note=visibilitySection.querySelector("#profile-visibility-note");
 const {data:visibility,error:visibilityError}=await db.from("user_profile_privacy").select([...visibilityFields.map(x=>x[0]),"default_post_audience"].join(",")).eq("user_id",user.id).maybeSingle();
 const missingPrivacySchema=visibilityError&&(visibilityError.code==="PGRST205"||visibilityError.code==="42P01"||visibilityError.code==="PGRST204");
 if(visibilityError&&!missingPrivacySchema)throw visibilityError;
 if(missingPrivacySchema){
  note.textContent="Field-level visibility is ready in the User Panel, but the profile-completion migration has not been applied to Supabase. These controls are disabled until the Owner-approved migration is applied.";
  vf.querySelectorAll("select,button").forEach(x=>x.disabled=true);
 }else{
  for(const [name] of visibilityFields)vf.elements[name].value=visibility?.[name]||"public";
  vf.elements.default_post_audience.value=visibility?.default_post_audience||"public";
  const save=document.createElement("button");save.type="submit";save.textContent="Save profile visibility";vf.append(save);
  vf.onsubmit=async e=>{
   e.preventDefault();if(!vf.reportValidity())return;save.disabled=true;say("Saving profile visibility…");
   try{
    const payload={user_id:user.id,updated_at:new Date().toISOString()};
    for(const [name] of visibilityFields)payload[name]=vf.elements[name].value;
    payload.default_post_audience=vf.elements.default_post_audience.value;
    const {error}=await db.from("user_profile_privacy").upsert(payload,{onConflict:"user_id"});
    if(error)throw error;
    say("Profile visibility settings saved.",true);
   }catch(err){say(err.message||"Profile visibility could not be saved.");}
   finally{save.disabled=false;}
  };
 }
 f.onsubmit=async e=>{
  e.preventDefault();const b=f.querySelector("button");b.disabled=true;say("Saving privacy preferences…");
  try{
   const{error}=await db.from("user_privacy_preferences").upsert({user_id:user.id,profile_discoverable:f.elements.profile_discoverable.checked,allow_product_personalization:f.elements.allow_product_personalization.checked,updated_at:new Date().toISOString()},{onConflict:"user_id"});
   if(error)throw error;
   say("Privacy preferences saved.",true);
  }catch(err){say(err.message||"Could not save privacy preferences.");}
  finally{b.disabled=false;}
 };
 const exportButton=$("#privacy-export");
 if(exportButton)exportButton.onclick=async()=>{
  exportButton.disabled=true;say("Preparing your account export…");
  try{
   const tables=["user_profiles","user_notification_preferences","user_privacy_preferences","user_profile_privacy","user_account_requests","account_activity"];
   const entries=await Promise.all(tables.map(async table=>{
    const result=await db.from(table).select("*").eq(table==="user_profiles"?"id":"user_id",user.id).limit(1000);
    if(result.error&&(result.error.code==="PGRST205"||result.error.code==="42P01"))return [table,{available:false,reason:"Table is not available in the connected schema."}];
    if(result.error)throw result.error;
    return [table,{available:true,records:result.data||[]}];
   }));
   const payload={exported_at:new Date().toISOString(),account:{id:user.id,email:user.email||null,created_at:user.created_at||null},data:Object.fromEntries(entries)};
   const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
   const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="nextgen-account-export.json";document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
   say("Your available account data export has been generated on this device.",true);
  }catch(err){say(err.message||"Account export could not be generated.");}
  finally{exportButton.disabled=false;}
 };
 const requestForm=$("#account-request-form"),requestList=$("#account-request-list");
 async function loadAccountRequests(){
  if(!requestList)return;
  requestList.replaceChildren();
  const {data:requests,error}=await db.from("user_account_requests").select("id,request_type,status,reason,requested_at,reviewed_at,reviewer_note").eq("user_id",user.id).order("requested_at",{ascending:false}).limit(20);
  if(error)throw error;
  if(!requests?.length){requestList.textContent="You have not submitted any account status requests.";return;}
  for(const item of requests){
   const card=document.createElement("article");card.className="account-item";
   const heading=document.createElement("strong");heading.textContent=(item.request_type==="delete"?"Delete account":"Deactivate account")+" · "+item.status;
   const meta=document.createElement("p");meta.className="account-muted";meta.textContent="Submitted: "+date(item.requested_at)+(item.reviewed_at?" · Reviewed: "+date(item.reviewed_at):"");
   const reason=document.createElement("p");reason.textContent=item.reason||"No reason provided.";
   card.append(heading,meta,reason);
   if(item.reviewer_note){const review=document.createElement("p");review.className="account-muted";review.textContent="Review note: "+item.reviewer_note;card.append(review);}
   if(item.status==="pending"){
    const cancel=document.createElement("button");cancel.type="button";cancel.className="secondary";cancel.textContent="Cancel request";
    cancel.onclick=async()=>{cancel.disabled=true;say("Cancelling request…");try{const{error}=await db.from("user_account_requests").update({status:"cancelled"}).eq("id",item.id).eq("user_id",user.id);if(error)throw error;say("Account request cancelled.",true);await loadAccountRequests();}catch(err){say(err.message||"Request could not be cancelled.");cancel.disabled=false;}};
    card.append(cancel);
   }
   requestList.append(card);
  }
 }
 if(requestForm){
  requestForm.onsubmit=async e=>{
   e.preventDefault();if(!requestForm.reportValidity())return;
   const b=requestForm.querySelector('button[type="submit"]');b.disabled=true;say("Submitting account status request…");
   try{
    const{error}=await db.from("user_account_requests").insert({user_id:user.id,request_type:requestForm.elements.request_type.value,reason:requestForm.elements.reason.value.trim(),status:"pending"});
    if(error)throw error;
    requestForm.reset();say("Your request has been submitted for review. Your account has not been deactivated or deleted.",true);await loadAccountRequests();
   }catch(err){say(err.message||"Account request could not be submitted.");}
   finally{b.disabled=false;}
  };
  await loadAccountRequests();
 }
}
async function activity(){
 const pageSize=25;let offset=0,filter="all",busy=false;
 const list=$("#activity-list"),summary=$("#activity-summary"),prev=$("#activity-prev"),next=$("#activity-next"),filterControl=$("#activity-filter");
 const groups={account:["account.signup","account.signin","account.signout"],profile:["profile.updated"],settings:["settings.updated"],security:["password.reset_requested"]};
 const destinations={"account.signup":"../settings/","account.signin":"../security/","account.signout":"../security/","profile.updated":"../profile/","settings.updated":"../settings/","password.reset_requested":"../security/"};
 const labels={"account.signup":"Account created","account.signin":"Signed in","account.signout":"Signed out","profile.updated":"Profile updated","settings.updated":"Settings updated","password.reset_requested":"Password recovery requested"};
 async function load(reset=false){
  if(busy)return;busy=true;if(reset)offset=0;
  list.textContent="Loading activity…";summary.textContent="";prev.disabled=true;next.disabled=true;filterControl.disabled=true;
  try{
   let q=db.from("account_activity").select("id,action_code,details,created_at",{count:"exact"}).eq("user_id",user.id).order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+pageSize-1);
   if(filter!=="all")q=q.in("action_code",groups[filter]||[]);
   const{data,error,count}=await q;if(error)throw error;
   const rows=data||[],total=Number(count||0);
   if(rows.length===0&&offset>0&&offset>=total){offset=Math.max(0,Math.floor(Math.max(0,total-1)/pageSize)*pageSize);busy=false;return load();}
   summary.textContent=total?("Showing "+(offset+1)+"–"+(offset+rows.length)+" of "+total+" recorded events"):"No events match this filter.";
   list.innerHTML=rows.length?rows.map(x=>{
    const code=String(x.action_code||"unknown"),label=labels[code]||code.split(".").map(s=>s.replace(/_/g," ")).join(" · "),target=destinations[code];
    return '<article class="account-item"><div><h3>'+esc(label)+'</h3><p class="account-muted">'+esc(date(x.created_at))+'</p></div>'+(target?'<a href="'+target+'">View related page</a>':'')+'<button type="button" class="secondary" data-activity-delete="'+esc(x.id)+'">Remove from my activity</button></article>';
   }).join(""):'<div class="account-item">No account activity has been recorded yet.</div>';
   prev.disabled=offset===0;next.disabled=offset+rows.length>=total;
  }catch(err){list.textContent=err.message||"Activity could not be loaded.";summary.textContent="Activity could not be loaded. Use Refresh to try again.";say("Could not load account activity.");}
  finally{busy=false;filterControl.disabled=false;}
 }
 list.onclick=async e=>{
  const b=e.target.closest("[data-activity-delete]");if(!b)return;
  if(!confirm("Remove this activity entry from your visible history? Private security audit records are not affected."))return;
  b.disabled=true;try{
   const{error}=await db.from("account_activity").delete().eq("id",b.dataset.activityDelete).eq("user_id",user.id);
   if(error)throw error;
   say("Activity entry removed from your history.",true);await load();
  }catch(err){say(err.message||"Activity entry could not be removed.");b.disabled=false;}
 };
 filterControl.onchange=e=>{filter=e.target.value;load(true);};
 $("#activity-refresh").onclick=()=>load();
 prev.onclick=()=>{if(busy||offset===0)return;offset=Math.max(0,offset-pageSize);load();};
 next.onclick=()=>{if(busy||next.disabled)return;offset+=pageSize;load();};
 await load(true);
}
async function subscription(){const [{data:plans,error:pe},{data:subs,error:se}]=await Promise.all([db.from("payment_plans").select("plan_code,display_name,description,price_amount,currency,billing_interval").eq("is_active",true).order("price_amount"),db.from("user_subscriptions").select("plan_code,amount,currency,status,starts_at,ends_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(5)]);if(pe||se)throw pe||se;$("#plan-list").innerHTML=(plans||[]).map(p=>'<article class="plan-card"><h3>'+esc(p.display_name)+'</h3><div class="plan-price">'+(Number(p.price_amount)===0?"Free":money(p.price_amount))+'</div><p class="account-muted">'+esc(p.description||p.billing_interval)+'</p><button type="button" class="secondary" data-plan="'+esc(p.plan_code)+'" '+(Number(p.price_amount)===0?"disabled":"")+'>'+(Number(p.price_amount)===0?"Current base plan":"Choose plan")+'</button></article>').join("");$("#plan-list").onclick=e=>{const b=e.target.closest("[data-plan]");if(!b)return;location.href="./payment.html?plan="+encodeURIComponent(b.dataset.plan);};$("#subscription-history").innerHTML=subs?.length?subs.map(s=>'<article class="account-item"><strong>'+esc(s.plan_code)+'</strong><p class="account-muted">'+esc(s.status)+' · '+esc(date(s.starts_at))+' – '+esc(date(s.ends_at))+'</p></article>').join(""):'<p class="account-muted">No paid subscription history found.</p>';}
async function payment(){const planCode=new URLSearchParams(location.search).get("plan");if(!planCode){say("Choose a plan first.");return;}const{data:plan,error}=await db.from("payment_plans").select("plan_code,display_name,price_amount,currency,billing_interval").eq("plan_code",planCode).eq("is_active",true).maybeSingle();if(error)throw error;if(!plan){say("This plan is not available.");return;}$("#payment-plan").textContent=plan.display_name+" · "+money(plan.price_amount);$("#payment-amount").textContent=money(plan.price_amount);const{data:requests,error:re}=await db.from("payment_requests").select("id,provider,status,customer_reference,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(10);if(re)throw re;$("#payment-history").innerHTML=requests?.length?requests.map(x=>'<article class="account-item"><strong>'+esc(x.provider)+'</strong><p class="account-muted">'+esc(x.status)+' · '+esc(x.customer_reference||"TxID not submitted")+' · '+esc(date(x.created_at))+'</p></article>').join(""):'<p class="account-muted">No payment requests yet.</p>';say("Payment receiver details are not configured in the currently verified public schema. Checkout is safely paused; do not send money to an unverified number.");$("#payment-submit").disabled=true;$("#receiver-unavailable").hidden=false;}
function help(){const f=$("#help-form");f.onsubmit=async e=>{e.preventDefault();const textBody="NEXTGEN Support Request\nTopic: "+f.elements.topic.value+"\n\n"+f.elements.message.value;try{await navigator.clipboard.writeText(textBody);say("Support request copied. Send it only through NEXTGEN's official support channel.",true);}catch{say("Clipboard access is unavailable. Select and copy your message manually.");}};}
init().catch(err=>{console.error(err);say(err.message||"This page could not load.");});