import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.0/+esm";
const config=window.NEXTGEN_USER_PANEL_CONFIG||{},$=s=>document.querySelector(s),form=$("#profile-form"),status=$("#profile-status");
let user,savedValues={};
const db=createClient(config.supabaseUrl,config.supabasePublishableKey);
function say(message,success=false){status.textContent=message;status.classList.toggle("success",success);}
function valuesFromForm(){return Object.fromEntries(new FormData(form).entries());}
function renderPreview(v){const name=v.display_name?.trim()||"Your profile",username=v.username?.trim()?"@"+v.username.trim():"";$("#profile-display-heading").textContent=name;$("#profile-username-heading").textContent=username||"Choose a username";$("#profile-avatar").textContent=name.slice(0,1).toUpperCase();$("#profile-preview").textContent=[name,username,v.bio?.trim()].filter(Boolean).join(" · ");}
function updateCounters(){for(const key of ["bio","interests_lifestyle","personal_background"]){const node=document.querySelector('[data-count="'+key+'"]');if(node)node.textContent=form.elements[key].value.length;}}
function setFormValues(v){for(const [key,value]of Object.entries(v))if(form.elements[key])form.elements[key].value=value??"";renderPreview(v);updateCounters();}
async function init(){
 if(!config.supabaseUrl||!config.supabasePublishableKey)throw Error("NEXTGEN public configuration is missing.");
 const{data:{session},error:authError}=await db.auth.getSession();if(authError)throw authError;if(!session){location.replace("../auth.html");return;}user=session.user;
 const{data,error}=await db.from("user_profiles").select("display_name,username,bio,preferred_language,interests_lifestyle,personal_background").eq("id",user.id).maybeSingle();if(error)throw error;
 savedValues={display_name:data?.display_name||user.user_metadata?.display_name||"",username:data?.username||"",bio:data?.bio||"",preferred_language:data?.preferred_language||"bn",interests_lifestyle:data?.interests_lifestyle||"",personal_background:data?.personal_background||""};setFormValues(savedValues);
 form.addEventListener("input",e=>{if(e.target.matches("input,textarea,select")){updateCounters();renderPreview(valuesFromForm());}});
 form.addEventListener("reset",()=>setTimeout(()=>{setFormValues(savedValues);say("Unsaved changes discarded.");},0));
 form.addEventListener("submit",async e=>{e.preventDefault();if(!form.reportValidity())return;const button=form.querySelector('[type="submit"]'),v=valuesFromForm();v.display_name=v.display_name.trim();v.username=v.username.trim().replace(/^@/,"");for(const key of ["bio","interests_lifestyle","personal_background"])v[key]=v[key].trim();
 if(v.username&&!/^[A-Za-z0-9_]{3,30}$/.test(v.username)){say("Username must contain 3–30 letters, numbers or underscores.");form.elements.username.focus();return;}
 button.disabled=true;say("Saving your profile…");try{const{error:saveError}=await db.from("user_profiles").upsert({id:user.id,...v},{onConflict:"id"});if(saveError)throw saveError;savedValues={...v};setFormValues(savedValues);say("Your profile has been saved.",true);}catch(err){console.error("Profile save failed",err);say(err.message||"Your profile could not be saved. Your edits are still here.");}finally{button.disabled=false;}
 });
}
init().catch(err=>{console.error("Profile initialization failed",err);say(err.message||"Your profile could not be loaded.");});