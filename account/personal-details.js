import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm";
const cfg=window.NEXTGEN_SUPABASE_CONFIG||{},client=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey):null;
const form=document.getElementById("personalDetailsForm"),status=document.getElementById("personalDetailsStatus"),save=document.getElementById("savePersonalDetails");
const scalar=["hometown","current_city","country","education","institution","profession","workplace","personal_quote"];
const arrays=["languages","hobbies","favorite_music","favorite_books","favorite_movies","favorite_activities","interest_categories"];
const setStatus=(message,error=false)=>{status.textContent=message;status.dataset.state=error?"error":"success";};
function splitList(value){return value.split(",").map(item=>item.trim()).filter(Boolean).slice(0,30);}
async function init(){if(!client){setStatus("Account configuration is unavailable.",true);return;}
 const{data,error}=await client.auth.getUser();if(error||!data?.user){setStatus("Sign in to manage your Personal Details.",true);return;}
 const result=await client.from("user_profiles").select([...scalar,...arrays].join(",")).eq("id",data.user.id).maybeSingle();
 if(result.error)throw result.error;if(!result.data)throw new Error("Your profile could not be found.");
 for(const key of scalar)form.elements[key].value=result.data[key]||"";
 for(const key of arrays)form.elements[key].value=Array.isArray(result.data[key])?result.data[key].join(", "):"";
 setStatus("Your Personal Details are loaded.");}
form.addEventListener("submit",async event=>{event.preventDefault();save.disabled=true;
 try{const{data,error}=await client.auth.getUser();if(error||!data?.user)throw new Error("Please sign in again.");
 const values={};for(const key of scalar)values[key]=form.elements[key].value.trim()||null;for(const key of arrays)values[key]=splitList(form.elements[key].value);
 const result=await client.from("user_profiles").update(values).eq("id",data.user.id);if(result.error)throw result.error;setStatus("Personal Details saved successfully.");
 }catch(error){setStatus("Could not save Personal Details: "+(error?.message||"Please try again."),true);}finally{save.disabled=false;}});
init().catch(error=>setStatus("Could not load Personal Details: "+(error?.message||"Please try again."),true));
