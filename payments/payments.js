import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm";
const cfg=window.NEXTGEN_SUPABASE_CONFIG||{},$=id=>document.getElementById(id);
function notify(message){const t=$("toast");if(!t)return;t.textContent=message;t.classList.add("show");window.setTimeout(()=>t.classList.remove("show"),2800)}
const money=(amount,currency="BDT")=>new Intl.NumberFormat("en-BD",{style:"currency",currency,maximumFractionDigits:0}).format(amount);
const planOrder=["free","pro_monthly","pro_6_months","pro_yearly","business_monthly","business_6_months","business_yearly"];
const planBenefits={
 free:["Basic AI Chat access","Personal Notes & Tasks","Starter tools and learning access","NEXTGEN account and profile"],
 pro:["Expanded AI Chat access","AI Vision and advanced Research","AI writing and content assistance","Advanced Code Studio capabilities","Higher workspace storage allowance","Priority AI processing"],
 business:["All Pro plan benefits","Business dashboard and workspace","Store, product and inventory management","Order and customer management","Business reports and team workspace","Employee roles and business AI assistance"]
};
const savings={pro_6_months:"Save 10% vs monthly",pro_yearly:"Save 20% vs monthly",business_6_months:"Save 10% vs monthly",business_yearly:"Save 20% vs monthly"};
function node(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function makePlanCard(plan){
 const code=plan.plan_code,group=code.startsWith("business")?"business":code.startsWith("pro")?"pro":"free";
 const card=node("article","plan-card"+(code==="pro_monthly"?" recommended":""));
 const top=node("div","plan-top"),name=node("h3","plan-name",plan.display_name.replace("NEXTGEN ",""));
 top.append(name);if(code==="pro_monthly")top.append(node("span","plan-tag","POPULAR"));
 if(code==="free")top.append(node("span","plan-tag","STARTER"));
 const desc=node("p","plan-desc",plan.description);
 const price=node("div","plan-price",plan.price_amount===0?"৳0":money(plan.price_amount,plan.currency));
 price.append(node("span","plan-period"," / "+(plan.billing_interval==="monthly"?"month":plan.billing_interval==="six_months"?"6 months":plan.billing_interval==="yearly"?"year":"forever")));
 const save=node("div","plan-save",savings[code]||"No payment required");
 const divider=node("div","plan-divider"),list=node("ul","plan-features");
 (planBenefits[group]||[]).forEach(item=>list.append(node("li","",item)));
 card.append(top,desc,price,save,divider,list);
 if(Number(plan.price_amount)>0){
  const form=node("form","payment-submit"),methodLabel=node("label","", "Payment method");
  const select=node("select");select.required=true;select.name="provider";select.id="provider-"+code;methodLabel.htmlFor=select.id;
  for(const [v,t] of [["bkash","bKash"],["nagad","Nagad"],["rocket","Rocket"]]){const o=node("option","",t);o.value=v;select.append(o)}
  const trxLabel=node("label","","Transaction ID / TrxID"),trx=node("input");trx.required=true;trx.minLength=4;trx.maxLength=120;trx.autocomplete="off";trx.name="trxid";trx.id="trxid-"+code;trx.placeholder="Enter TrxID from your receipt";trxLabel.htmlFor=trx.id;
  const hint=node("p","payment-hint","Your TrxID will be saved securely as Pending Verification. Automatic provider verification will be enabled after the official merchant API is connected. Never enter your PIN or OTP.");
  const btn=node("button","","Submit transaction ID");btn.type="submit";
  const formStatus=node("p","payment-hint","");formStatus.setAttribute("role","status");formStatus.setAttribute("aria-live","polite");
  form.append(methodLabel,select,trxLabel,trx,hint,btn,formStatus);
  form.addEventListener("submit",async e=>{e.preventDefault();if(!form.reportValidity())return;btn.disabled=true;btn.textContent="Submitting…";formStatus.textContent="";
   try{
    const{error}=await window.__NEXTGEN_SB.from("payment_requests").insert({user_id:window.__NEXTGEN_USER.id,plan_code:plan.plan_code,amount:plan.price_amount,currency:plan.currency,provider:select.value,customer_reference:trx.value.trim()});
    if(error)throw error;
    trx.value="";
    btn.disabled=false;btn.textContent="Submit another transaction ID";
    formStatus.textContent="Request saved. Status: Pending verification. Your subscription will not activate until the Owner verifies the transaction.";
    try{await loadHistory()}catch(historyError){formStatus.textContent+=" Payment history could not refresh; your request was saved. Refresh the page to check its status."}
   }catch(err){
    btn.disabled=false;btn.textContent="Submit transaction ID";
    const duplicate=err?.code==="23505"||/payment_requests_provider_trxid_unique/i.test(err?.message||"");
    formStatus.textContent=duplicate?"This TrxID has already been submitted for this provider. Check your receipt and try again.":(err?.message||"Could not submit the payment request. Please try again.");
   }
  });
  card.append(form);
 }else card.append(node("div","plan-action","No payment required · Starter access"));
 return card;
}
async function loadHistory(){
 const{data,error}=await window.__NEXTGEN_SB.from("payment_requests").select("id,plan_code,amount,currency,provider,status,created_at").eq("user_id",window.__NEXTGEN_USER.id).order("created_at",{ascending:false}).limit(30);
 if(error)throw error;const wrap=$("paymentHistory");wrap.replaceChildren();
 if(!data?.length){wrap.append(node("article","feature","No payment requests yet."));return}
 for(const r of data){
  const a=node("article","feature history-card"),code=r.plan_code.replaceAll("_"," ").toUpperCase();
  const title=node("strong","",code+" · "+r.provider.toUpperCase());
  const labels={created:"PENDING VERIFICATION",pending:"PENDING VERIFICATION",under_review:"UNDER REVIEW",paid:"PAID · SUBSCRIPTION ACTIVE",failed:"REJECTED",cancelled:"CANCELLED",refunded:"REFUNDED"};
  const status=node("small","","Status: "+(labels[r.status]||r.status.replaceAll("_"," ").toUpperCase()));
  const amount=node("div","metric",money(r.amount,r.currency));
  const meta=node("small","",new Date(r.created_at).toLocaleString()+" · Ref "+r.id.slice(0,8));
  a.append(title,status,amount,meta);
  if(["created","pending"].includes(r.status)){
   const cancel=node("button","secondary","Cancel request");cancel.type="button";
   cancel.addEventListener("click",async()=>{
    if(!confirm("Cancel this unreviewed payment request? The request will remain in your history."))return;
    cancel.disabled=true;cancel.textContent="Cancelling…";
    try{
     const{data:updated,error}=await window.__NEXTGEN_SB.from("payment_requests").update({status:"cancelled"}).eq("id",r.id).eq("user_id",window.__NEXTGEN_USER.id).select("id").maybeSingle();
     if(error)throw error;
     if(!updated)throw new Error("This request can no longer be cancelled. Refresh to see its latest status.");
     await loadHistory();notify("Payment request cancelled.");
    }catch(error){cancel.disabled=false;cancel.textContent="Cancel request";notify(error?.message||"Could not cancel the payment request.");}
   });
   a.append(cancel);
  }
  wrap.append(a);
 }
}
async function start(){
 if(!cfg.url||!cfg.publishableKey)throw new Error("Supabase public configuration is missing.");
 const sb=createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 const{data:{user},error:authError}=await sb.auth.getUser();if(authError||!user){location.href="../account/auth.html?next=payments";return}
 window.__NEXTGEN_SB=sb;window.__NEXTGEN_USER=user;$("connectionStatus").textContent="SUPABASE CONNECTED · SIGNED IN";
 const{data:plans,error}=await sb.from("payment_plans").select("plan_code,display_name,description,price_amount,currency,billing_interval").eq("is_active",true);
 if(error)throw error;const wrap=$("plans");wrap.replaceChildren();
 const sorted=(plans||[]).sort((a,b)=>planOrder.indexOf(a.plan_code)-planOrder.indexOf(b.plan_code));
 if(!sorted.length){wrap.append(node("article","plan-card","No subscription plans are available right now. Please try again later."));return}
 for(const p of sorted)wrap.append(makePlanCard(p));
 try{await loadHistory()}catch(historyError){$("paymentHistory").replaceChildren(node("article","feature","Plans loaded, but payment history could not be refreshed. Reload the page to try again."));}
}
start().catch(e=>{$("connectionStatus").textContent="CONNECTION ERROR";$("plans").replaceChildren(node("article","plan-card",e.message||"Could not load plans."))});
