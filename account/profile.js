import{createClient}from"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const $=s=>document.querySelector(s),cfg=window.NEXTGEN_SUPABASE_CONFIG||{},status=$("#profile-status");
const sb=createClient(cfg.url,cfg.publishableKey);
let authPhone="",profilePhone="",profileName="";
function normalizePhoneNumber(raw){
 let phone=String(raw||"").trim().replace(/[\s().-]/g,"");
 if(phone.startsWith("00"))phone="+"+phone.slice(2);
 if(/^01[3-9]\d{8}$/.test(phone))phone="+88"+phone;
 else if(/^8801[3-9]\d{8}$/.test(phone))phone="+"+phone;
 if(!/^\+[1-9]\d{7,14}$/.test(phone))throw new Error("Enter a valid phone number with country code, for example +8801XXXXXXXXX.");
 return phone;
}
async function init(){
 const{data:{user},error:userError}=await sb.auth.getUser();
 if(userError)throw userError;
 if(!user){location.href="auth.html";return}
 authPhone=user.phone||"";
 $("#email").value=user.email||"";
 const{data,error}=await sb.from("user_profiles").select("display_name,username,phone_number,bio").eq("id",user.id).maybeSingle();
 if(error)throw error;
 const profile=data||{};\n profileName=profile.display_name||"";
 profilePhone=profile.phone_number||"";
 $("#display-name").value=profile.display_name||"";
 $("#username").value=profile.username||"";
 $("#phone").value=authPhone||profilePhone;
 $("#bio").value=profile.bio||"";
  $("#avatar").textContent=(profile.display_name||"U").trim().charAt(0).toUpperCase();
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
 const payload={username:$("#username").value.trim()||null,phone_number:normalizedPhone||null,bio:$("#bio").value.trim()||null,updated_at:new Date().toISOString()};
 const{error}=await sb.from("user_profiles").upsert({id:user.id,...payload},{onConflict:"id"});
 if(error){status.textContent=authPhone===normalizedPhone&&normalizedPhone?"Phone login number was linked, but profile details could not be saved: "+error.message:"Profile could not be saved: "+error.message;return}
 await sb.from("account_activity").insert({user_id:user.id,action_code:"profile.updated",details:{fields:["username","phone_number","bio"]}});
 status.textContent="Profile saved successfully.";
 $("#avatar").textContent=(profileName||"U").trim().charAt(0).toUpperCase();
};
init().catch(error=>{status.textContent=error?.message||"Profile could not be loaded. Please refresh and try again.";console.error(error)});