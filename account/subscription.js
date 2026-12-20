import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm";
const cfg=window.NEXTGEN_SUPABASE_CONFIG||{};
const $=id=>document.getElementById(id);
const money=(amount,currency)=>new Intl.NumberFormat("en-BD",{style:"currency",currency:currency||"BDT",maximumFractionDigits:2}).format(Number(amount));
function notify(message){const t=$("toast");if(!t)return;t.textContent=message;t.classList.add("show");window.setTimeout(()=>t.classList.remove("show"),2800)}
function showError(message){$("current-plan").textContent="Unavailable";$("current-plan-status").textContent=message;$("billing-history").textContent="Could not load billing history."}
async function start(){
 if(!cfg.url||!cfg.publishableKey)throw new Error("Account service configuration is missing.");
 const sb=createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 const {data:{user},error:authError}=await sb.auth.getUser();
 if(authError||!user){location.href="../account/auth.html?next=account-subscription";return}
 const [subRes,payRes]=await Promise.all([
  sb.from("user_subscriptions").select("id,plan_code,status,amount,currency,starts_at,ends_at,payment_plans(display_name)").eq("user_id",user.id).eq("status","active").gt("ends_at",new Date().toISOString()).order("ends_at",{ascending:false}).limit(1).maybeSingle(),
  sb.from("payment_requests").select("id,plan_code,amount,currency,provider,status,created_at,reviewer_note").eq("user_id",user.id).order("created_at",{ascending:false}).limit(30)
 ]);
 if(subRes.error)throw subRes.error;
 if(payRes.error)throw payRes.error;
 const sub=subRes.data;
 $("current-plan").textContent=sub?.payment_plans?.display_name||"NEXTGEN Free";
 $("current-plan-status").textContent=sub?"Active · Paid subscription":"Starter access · No active paid subscription";
 $("current-plan-dates").textContent=sub?("Valid until "+new Date(sub.ends_at).toLocaleString()):"Choose a plan to request a paid subscription.";
 const root=$("billing-history");root.replaceChildren();
 const rows=payRes.data||[];
 if(!rows.length){const p=document.createElement("p");p.className="muted";p.textContent="No payment requests yet.";root.append(p);return}
 rows.forEach(row=>{
  const item=document.createElement("article");item.className="panel";
  const title=document.createElement("strong");title.textContent=row.plan_code.replaceAll("_"," ").toUpperCase()+" · "+row.provider.toUpperCase();
  const status=document.createElement("p");status.className="muted";
  const labels={created:"Pending verification",pending:"Pending verification",under_review:"Under review",paid:"Approved · subscription activated",failed:"Rejected",cancelled:"Cancelled",refunded:"Refunded"};
  status.textContent="Status: "+(labels[row.status]||row.status);
  const amount=document.createElement("div");amount.className="metric";amount.textContent=money(row.amount,row.currency);
  const date=document.createElement("small");date.className="muted";date.textContent=new Date(row.created_at).toLocaleString()+" · Ref "+row.id.slice(0,8);
  item.append(title,status,amount,date);
  if(row.reviewer_note){const note=document.createElement("p");note.className="muted";note.textContent="Owner note: "+row.reviewer_note;item.append(note)}
  if(["created","pending"].includes(row.status)){
   const cancel=document.createElement("button");cancel.type="button";cancel.className="secondary";cancel.textContent="Cancel request";
   cancel.addEventListener("click",async()=>{
    if(!confirm("Cancel this unreviewed payment request? It will remain in your payment history."))return;
    cancel.disabled=true;cancel.textContent="Cancelling…";
    try{
     const{data:updated,error}=await sb.from("payment_requests").update({status:"cancelled"}).eq("id",row.id).eq("user_id",user.id).select("id").maybeSingle();
     if(error)throw error;
     if(!updated)throw new Error("This request can no longer be cancelled. Refresh to check its latest status.");
     notify("Payment request cancelled.");
     await start();
    }catch(error){cancel.disabled=false;cancel.textContent="Cancel request";notify(error?.message||"Could not cancel the payment request.");}
   });
   item.append(cancel);
  }
  root.append(item);
 });
}
start().catch(e=>showError(e?.message||"Could not load subscription details."));
