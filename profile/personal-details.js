import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm";
const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const client = cfg.url && cfg.publishableKey ? createClient(cfg.url, cfg.publishableKey) : null;
const form = document.getElementById("personalDetailsForm");
const nameInput = document.getElementById("displayName");
const statusEl = document.getElementById("personalDetailsStatus");
const saveButton = document.getElementById("saveName");
function status(message, error=false){statusEl.textContent=message;statusEl.dataset.state=error?"error":"success";}
async function init(){
  if(!client){status("NEXTGEN configuration is unavailable.",true);return;}
  const {data,error}=await client.auth.getUser();
  const user=data?.user;
  if(error||!user){status("Sign in to manage Personal Details.",true);return;}
  const loaded=await client.from("user_profiles").select("id,display_name").eq("id",user.id).maybeSingle();
  if(loaded.error){status("Personal Details could not be loaded.",true);return;}
  nameInput.value=loaded.data?.display_name||user.user_metadata?.display_name||"";
  form.hidden=false;
  status("Your Personal Details are ready.");
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const display_name=nameInput.value.trim();
    if(!display_name||display_name.length>60){status("Display name must contain 1–60 characters.",true);return;}
    saveButton.disabled=true;saveButton.textContent="Saving…";
    const values={id:user.id,display_name,updated_at:new Date().toISOString()};
    const write=await client.from("user_profiles").upsert(values,{onConflict:"id"}).select("id").single();
    saveButton.disabled=false;saveButton.textContent="Save name";
    if(write.error){status("Name was not saved: "+write.error.message,true);return;}
    status("Display name updated.");
  });
}
init().catch(error=>{console.error("Personal Details error",error);status("Could not load Personal Details.",true);});