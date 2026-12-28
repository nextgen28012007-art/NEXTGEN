import{createClient}from"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const $=s=>document.querySelector(s),cfg=window.NEXTGEN_SUPABASE_CONFIG||{};
const sb=createClient(cfg.url,cfg.publishableKey);
let currentName="",nextChangeAt=null,ready=false;
function normalizeName(raw){
 const name=String(raw||"").trim().replace(/\s+/gu," ");
 const length=Array.from(name).length;
 if(length<2||length>40)throw new Error("Name must contain 2 to 40 characters.");
 if(!/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(name))throw new Error("Use Bengali or English letters, spaces, hyphens, apostrophes, or periods only.");
 if(/https?:\/\/|www[.]/i.test(name))throw new Error("Links and URLs are not allowed in a display name.");
 return name;
}
function message(value){$("#name-change-status").textContent=value;}
function dateText(value){return new Intl.DateTimeFormat(undefined,{dateStyle:"long",timeStyle:"short"}).format(value);}
async function init(){
 const{data:{user},error:userError}=await sb.auth.getUser();
 if(userError)throw userError;
 if(!user){location.href="auth.html";return;}
 const{data:profile,error}=await sb.from("user_profiles").select("display_name,display_name_changed_at").eq("id",user.id).maybeSingle();
 if(error)throw error;
 if(!profile)throw new Error("Your profile could not be found.");
 currentName=profile.display_name||"";
 $("#current-name").textContent=currentName||"—";
 if(profile.display_name_changed_at)nextChangeAt=new Date(Date.parse(profile.display_name_changed_at)+55*24*60*60*1000);
 if(nextChangeAt&&Date.now()<nextChangeAt.getTime()){
  $("#new-display-name").disabled=true;$("#preview-name").disabled=true;
  message("You can change your name again after "+dateText(nextChangeAt)+".");
 }else message("You can change your display name now. The 55-day limit is enforced by Supabase.");
 ready=true;
}
$("#name-change-form").addEventListener("submit",e=>e.preventDefault());
$("#new-display-name").addEventListener("input",()=>{$("#name-preview").hidden=true;$("#confirm-name-change").disabled=true;});
$("#preview-name").addEventListener("click",()=>{
 try{
  if(!ready)throw new Error("Name change is not available until the database migration is applied.");
  if(nextChangeAt&&Date.now()<nextChangeAt.getTime())throw new Error("You can change your name again after "+dateText(nextChangeAt)+".");
  const value=normalizeName($("#new-display-name").value);
  if(value===currentName)throw new Error("Your new name is the same as your current name.");
  $("#preview-current").textContent=currentName;$("#preview-new").textContent=value;
  $("#name-preview").hidden=false;$("#confirm-name-change").disabled=false;
  message("Review the preview, then confirm to save your new name.");
 }catch(error){message(error.message);}
});
$("#confirm-name-change").addEventListener("click",async()=>{
 const button=$("#confirm-name-change");button.disabled=true;
 try{
  if(!ready)throw new Error("Name change is not available until the database migration is applied.");
  const value=normalizeName($("#new-display-name").value);
  if($("#name-preview").hidden||value!==$("#preview-new").textContent)throw new Error("Please preview the name again before confirming.");
  const{data:{user},error:userError}=await sb.auth.getUser();
  if(userError)throw userError;if(!user){location.href="auth.html";return;}
  const{data,error}=await sb.from("user_profiles").update({display_name:value}).eq("id",user.id).select("display_name,display_name_changed_at").single();
  if(error)throw new Error(error.message);
  currentName=data.display_name;$("#current-name").textContent=currentName;$("#new-display-name").value="";$("#name-preview").hidden=true;
  nextChangeAt=new Date(Date.parse(data.display_name_changed_at)+55*24*60*60*1000);
  $("#new-display-name").disabled=true;$("#preview-name").disabled=true;
  message("Name updated successfully. You can change it again after "+dateText(nextChangeAt)+".");
 }catch(error){message(error?.message||"Name could not be changed. Please try again.");button.disabled=false;}
});
init().catch(error=>{message(error?.message||"Could not load your profile. Please refresh and try again.");console.error(error);});
