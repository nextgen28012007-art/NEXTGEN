import{createClient}from"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const $=s=>document.querySelector(s),cfg=window.NEXTGEN_SUPABASE_CONFIG||{},status=$("#profile-status");
const sb=createClient(cfg.url,cfg.publishableKey);
let authPhone="",profilePhone="",currentDisplayName="",nameChangeReady=false,nextNameChangeAt=null;
function normalizePhoneNumber(raw){
 let phone=String(raw||"").trim().replace(/[\s().-]/g,"");
 if(phone.startsWith("00"))phone="+"+phone.slice(2);
 if(/^01[3-9]\d{8}$/.test(phone))phone="+88"+phone;
 else if(/^8801[3-9]\d{8}$/.test(phone))phone="+"+phone;
 if(!/^\+[1-9]\d{7,14}$/.test(phone))throw new Error("Enter a valid phone number with country code, for example +8801XXXXXXXXX.");
 return phone;
}
function normalizeDisplayName(raw){
 const name=String(raw||"").trim().replace(/\\s+/gu," ");
 const length=Array.from(name).length;
 if(length<2||length>40)throw new Error("Name must contain 2 to 40 characters.");
 if(!/^[\\p{L}\\p{M}][\\p{L}\\p{M} .'-]*$/u.test(name))throw new Error("Use Bengali or English letters, spaces, hyphens, apostrophes, or periods only.");
 if(/https?:\\/\\/|www\\./i.test(name))throw new Error("Links and URLs are not allowed in a display name.");
 return name;
}
function showNameStatus(message){$("#name-change-status").textContent=message;}
function formatNextNameDate(value){
 return new Intl.DateTimeFormat(undefined,{dateStyle:"long",timeStyle:"short"}).format(value);
}
async function init(){
 const{data:{user},error:userError}=await sb.auth.getUser();
 if(userError)throw userError;
 if(!user){location.href="auth.html";return}
 authPhone=user.phone||"";
 $("#email").value=user.email||"";
 const{data,error}=await sb.from("user_profiles").select("display_name,username,phone_number,bio").eq("id",user.id).maybeSingle();
 if(error)throw error;
 const profile=data||{};
 profilePhone=profile.phone_number||"";
 $("#display-name").value=profile.display_name||"";
 $("#username").value=profile.username||"";
 $("#phone").value=authPhone||profilePhone;
 $("#bio").value=profile.bio||"";
  $("#avatar").textContent=(profile.display_name||"U").trim().charAt(0).toUpperCase();
 currentDisplayName=profile.display_name||"";
 $("#current-name").textContent=currentDisplayName||"—";
 const{data:nameMeta,error:nameMetaError}=await sb.from("user_profiles").select("display_name_changed_at").eq("id",user.id).maybeSingle();
 if(nameMetaError){
  showNameStatus("Name change is waiting for the approved database migration. Other profile settings remain available.");
  $("#new-display-name").disabled=true;
  $("#preview-name").disabled=true;
 }else{
  nameChangeReady=true;
  if(nameMeta?.display_name_changed_at){
   nextNameChangeAt=new Date(Date.parse(nameMeta.display_name_changed_at)+55*24*60*60*1000);
  }
  if(nextNameChangeAt&&Date.now()<nextNameChangeAt.getTime()){
   showNameStatus("You can change your name again after "+formatNextNameDate(nextNameChangeAt)+".");
   $("#new-display-name").disabled=true;
   $("#preview-name").disabled=true;
  }else{
   showNameStatus("You can change your display name now. The 55-day limit is enforced by Supabase.");
  }
 }
 if(cfg.phonePasswordLoginEnabled!==true){
  status.textContent="Phone login setup is not enabled yet. It requires Supabase Phone Provider ON and Phone Confirmations OFF. No phone update or SMS request will be made until this is configured.";
 }else{
  status.textContent="Phone login is enabled. Phone ownership is not verified when SMS confirmation is disabled; use only a number you control.";
 }
}
$("#profile-form").onsubmit=async e=>{
 e.preventDefault();
 if(!e.currentTarget.reportValidity())return;
 const{data:{user},error:userError}=await sb.auth.getUser();
 if(userError)throw userError;
 if(!user){location.href="auth.html";return}
 const enteredPhone=$("#phone").value.trim();
 const unchangedProfileOnlyPhone=!authPhone&&enteredPhone===profilePhone;
 const normalizedPhone=enteredPhone?(unchangedProfileOnlyPhone?profilePhone:normalizePhoneNumber(enteredPhone)):"";
 if(normalizedPhone!==authPhone&&!unchangedProfileOnlyPhone){
  if(cfg.phonePasswordLoginEnabled!==true)throw new Error("Phone login is not configured yet. No SMS was sent. Enable Supabase Phone Provider and turn Phone Confirmations OFF, then enable NEXTGEN phone-password login in the public config.");
  if(!normalizedPhone&&authPhone)throw new Error("To remove a linked phone number, contact NEXTGEN Support. Clearing this field will not silently leave phone login active.");
  const{error}=await sb.auth.updateUser({phone:normalizedPhone});
  if(error)throw new Error("Phone number could not be linked: "+error.message);
  authPhone=normalizedPhone;
 }
 const payload={display_name:$("#display-name").value.trim(),username:$("#username").value.trim()||null,phone_number:normalizedPhone||null,bio:$("#bio").value.trim()||null,updated_at:new Date().toISOString()};
 const{error}=await sb.from("user_profiles").upsert({id:user.id,...payload},{onConflict:"id"});
 if(error){status.textContent=authPhone===normalizedPhone&&normalizedPhone?"Phone login number was linked, but profile details could not be saved: "+error.message:"Profile could not be saved: "+error.message;return}
 await sb.from("account_activity").insert({user_id:user.id,action_code:"profile.updated",details:{fields:["display_name","username","phone_number","bio"]}});
 status.textContent="Profile saved successfully.";
 $("#avatar").textContent=payload.display_name.charAt(0).toUpperCase();
};
$("#name-change-form").onsubmit=e=>e.preventDefault();
$("#new-display-name").addEventListener("input",()=>{
 $("#name-preview").hidden=true;
 $("#confirm-name-change").disabled=true;
});
$("#preview-name").addEventListener("click",()=>{
 try{
  if(!nameChangeReady)throw new Error("Name change is not available until the database migration is applied.");
  if(nextNameChangeAt&&Date.now()<nextNameChangeAt.getTime())throw new Error("You can change your name again after "+formatNextNameDate(nextNameChangeAt)+".");
  const nextName=normalizeDisplayName($("#new-display-name").value);
  if(nextName===currentDisplayName)throw new Error("Your new name is the same as your current name.");
  $("#preview-current").textContent=currentDisplayName;
  $("#preview-new").textContent=nextName;
  $("#name-preview").hidden=false;
  $("#confirm-name-change").disabled=false;
  showNameStatus("Review the preview, then confirm to save your new name.");
 }catch(error){showNameStatus(error.message);}
});
$("#confirm-name-change").addEventListener("click",async()=>{
 const button=$("#confirm-name-change");
 button.disabled=true;
 try{
  if(!nameChangeReady)throw new Error("Name change is not available until the database migration is applied.");
  const nextName=normalizeDisplayName($("#new-display-name").value);
  if(nextName!==$("#preview-new").textContent||$("#name-preview").hidden)throw new Error("Please preview the name again before confirming.");
  const{data:{user},error:userError}=await sb.auth.getUser();
  if(userError)throw userError;
  if(!user){location.href="auth.html";return;}
  const{data,error}=await sb.from("user_profiles").update({display_name:nextName}).eq("id",user.id).select("display_name,display_name_changed_at").single();
  if(error)throw new Error(error.message);
  currentDisplayName=data.display_name;
  $("#display-name").value=currentDisplayName;
  $("#current-name").textContent=currentDisplayName;
  $("#avatar").textContent=currentDisplayName.trim().charAt(0).toUpperCase();
  $("#new-display-name").value="";
  $("#name-preview").hidden=true;
  nextNameChangeAt=new Date(Date.parse(data.display_name_changed_at)+55*24*60*60*1000);
  $("#new-display-name").disabled=true;
  $("#preview-name").disabled=true;
  showNameStatus("Name updated successfully. You can change it again after "+formatNextNameDate(nextNameChangeAt)+".");
 }catch(error){
  showNameStatus(error?.message||"Name could not be changed. Please try again.");
  button.disabled=false;
 }
});
init().catch(error=>{status.textContent=error?.message||"Profile could not be loaded. Please refresh and try again.";console.error(error)});