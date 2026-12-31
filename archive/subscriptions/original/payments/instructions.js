import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg=window.NEXTGEN_SUPABASE_CONFIG||{},$=id=>document.getElementById(id),params=new URLSearchParams(location.search),planCode=params.get("plan"),provider=params.get("provider");
const receiverNumber="01516557048",providers={bkash:"bKash",nagad:"Nagad",rocket:"Rocket"};
const money=(amount,currency="BDT")=>new Intl.NumberFormat("en-BD",{style:"currency",currency,maximumFractionDigits:0}).format(amount);
let sb,user,plan;
async function start(){
 if(!providers[provider])throw new Error("Invalid payment provider. Go back and select bKash, Nagad or Rocket.");
 if(!cfg.url||!cfg.publishableKey)throw new Error("Supabase public configuration is missing.");
 sb=createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 const{data:{user:current},error:authError}=await sb.auth.getUser();if(authError||!current){location.href="../account/auth.html?next=payments";return}user=current;
 if(!planCode)throw new Error("No plan was selected. Return to Subscription Management.");
 const{data,error}=await sb.from("payment_plans").select("plan_code,display_name,price_amount,currency,billing_interval").eq("plan_code",planCode).eq("is_active",true).maybeSingle();
 if(error)throw error;if(!data||!Number(data.price_amount))throw new Error("This paid plan is unavailable. Please choose another plan.");
 plan=data;$("providerTitle").textContent=providers[provider]+" Payment";$("planName").textContent=data.display_name;$("planPrice").textContent=money(data.price_amount,data.currency)+" · "+data.billing_interval.replaceAll("_"," ");
 $("backLink").href="checkout.html?plan="+encodeURIComponent(planCode);
}
$("copyNumber").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(receiverNumber);$("copyNumber").textContent="Copied";}catch{$("paymentStatus").textContent="Copy was unavailable. Please copy the number manually."}});
$("paymentForm").addEventListener("submit",async event=>{
 event.preventDefault();const button=$("submitPayment"),status=$("paymentStatus"),trxid=$("trxid").value.trim();
 if(!plan||!user||!sb)return;button.disabled=true;button.textContent="Submitting…";status.textContent="";
 try{const{data,error}=await sb.rpc("submit_subscription_payment",{p_plan_code:plan.plan_code,p_provider:provider,p_customer_reference:trxid});
 if(error)throw error;status.textContent="TXID saved. Pending Verification. Reference: "+String(data).slice(0,8);$("paymentForm").reset();button.textContent="Submitted · Pending Verification";
 }catch(error){status.textContent=error?.code==="23505"?"This TXID has already been submitted. Please check your receipt.":(error.message||"Could not submit TXID.");button.disabled=false;button.textContent="Submit TXID"}
});
start().catch(error=>{$("paymentStatus").textContent=error.message||"Could not load payment instructions.";$("planName").textContent="Payment setup unavailable"});
