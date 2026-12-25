import{createClient}from"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg=window.NEXTGEN_SUPABASE_CONFIG||{},$=id=>document.getElementById(id);
const money=(n,c="BDT")=>new Intl.NumberFormat("en-BD",{style:"currency",currency:c,maximumFractionDigits:0}).format(Number(n)||0);
const statusLabel={active:"Active",expired:"Expired",cancelled:"Cancelled",pending:"Pending verification",under_review:"Under review",paid:"Approved",failed:"Not approved",created:"Submitted"};
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
async function init(){
 const root=$("subscription-live");if(!root)return;
 if(!cfg.url||!cfg.publishableKey)throw Error("Account configuration is missing.");
 const sb=createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 const{data:{user},error:authError}=await sb.auth.getUser();if(authError||!user){location.replace("../account/auth.html?next=subscription");return}
 const [subs,payments]=await Promise.all([
  sb.from("user_subscriptions").select("id,plan_code,amount,currency,status,starts_at,ends_at,created_at,payment_plans(display_name)").eq("user_id",user.id).order("created_at",{ascending:false}).limit(10),
  sb.from("payment_requests").select("id,plan_code,amount,currency,provider,status,created_at,reviewer_note").eq("user_id",user.id).order("created_at",{ascending:false}).limit(20)
 ]);
 const err=subs.error||payments.error;if(err)throw err;
 const active=(subs.data||[]).find(s=>s.status==="active"&&(!s.ends_at||new Date(s.ends_at)>new Date()));
 root.replaceChildren();
 const summary=el("article","panel");
 summary.append(el("span","tag","CURRENT SUBSCRIPTION"),el("h2","",active?.payment_plans?.display_name||"NEXTGEN Free"));
 summary.append(el("p","muted",active?("Active · "+money(active.amount,active.currency)):"No paid subscription is currently active."));
 if(active?.ends_at)summary.append(el("p","muted","Valid until "+new Date(active.ends_at).toLocaleString()));
 const cta=el("a","primary","Explore subscription plans");cta.href="../payments/";summary.append(cta);root.append(summary);
 const hist=el("article","panel");hist.append(el("h2","","Payment history"));
 if(!payments.data?.length)hist.append(el("p","muted","No payment requests yet."));
 else payments.data.forEach(p=>{const item=el("div","list");item.append(el("strong","",p.plan_code.replaceAll("_"," ").toUpperCase()+" · "+String(p.provider).toUpperCase()),el("p","muted",money(p.amount,p.currency)+" · "+(statusLabel[p.status]||p.status)+" · "+new Date(p.created_at).toLocaleString()));if(p.reviewer_note)item.append(el("small","muted","Review note: "+p.reviewer_note));hist.append(item)});
 root.append(hist);
 const subhist=el("article","panel");subhist.append(el("h2","","Subscription records"));
 if(!subs.data?.length)subhist.append(el("p","muted","No subscription records yet."));
 else subs.data.forEach(s=>{const item=el("div","list");item.append(el("strong","",s.payment_plans?.display_name||s.plan_code),el("p","muted",statusLabel[s.status]||s.status));if(s.ends_at)item.append(el("small","muted","Ends "+new Date(s.ends_at).toLocaleString()));subhist.append(item)});
 root.append(subhist);
}
init().catch(e=>{const root=$("subscription-live");if(root)root.replaceChildren(el("p","error","Could not load subscription details: "+(e.message||"Please refresh and try again.")))});
