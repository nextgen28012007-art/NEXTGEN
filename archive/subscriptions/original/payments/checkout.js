import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg=window.NEXTGEN_SUPABASE_CONFIG||{},$=id=>document.getElementById(id),params=new URLSearchParams(location.search),planCode=params.get("plan");
const money=(amount,currency="BDT")=>new Intl.NumberFormat("en-BD",{style:"currency",currency,maximumFractionDigits:0}).format(amount);
async function start(){
 if(!cfg.url||!cfg.publishableKey)throw new Error("Supabase public configuration is missing.");
 const sb=createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 const{data:{user},error:authError}=await sb.auth.getUser();if(authError||!user){location.href="../account/auth.html?next=payments";return}
 if(!planCode)throw new Error("No plan was selected. Return to Subscription Management and choose a plan.");
 const{data,error}=await sb.from("payment_plans").select("plan_code,display_name,price_amount,currency,billing_interval").eq("plan_code",planCode).eq("is_active",true).maybeSingle();
 if(error)throw error;if(!data||!Number(data.price_amount))throw new Error("This paid plan is unavailable. Please choose another plan.");
 $("planName").textContent=data.display_name;$("planPrice").textContent=money(data.price_amount,data.currency)+" · "+data.billing_interval.replaceAll("_"," ");
 for(const provider of ["bkash","nagad","rocket"])$(provider+"Link").href="instructions.html?plan="+encodeURIComponent(planCode)+"&provider="+provider;
}
start().catch(error=>{$("planName").textContent="Payment setup unavailable";$("planPrice").textContent=error.message||"Could not load plan."});
