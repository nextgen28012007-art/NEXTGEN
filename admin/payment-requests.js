import{createClient}from"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg=window.NEXTGEN_SUPABASE_CONFIG||{},$=s=>document.querySelector(s),app=$("#app"),toast=$("#toast");
let sb=null,rows=[];
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=(n,c="BDT")=>new Intl.NumberFormat("en-BD",{style:"currency",currency:c,maximumFractionDigits:0}).format(Number(n)||0);
function note(m){toast.textContent=m;toast.className="toast show";setTimeout(()=>toast.className="toast",3000)}
function gate(title,message){app.innerHTML='<section class="auth"><div class="card"><span class="eyebrow">OWNER ONLY · PAYMENT REVIEW</span><h1>'+esc(title)+'</h1><p class="error">'+esc(message)+'</p><p><a href="../account/security.html">Open Security settings →</a></p><p><a href="../account/auth.html?next=payment-review">Verify and continue →</a></p><a href="index.html">Back to Owner Dashboard</a></div></section>'}
async function init(){
 if(!cfg.url||!cfg.publishableKey)throw Error("Supabase public configuration is missing.");
 sb=createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 const{data:{session}}=await sb.auth.getSession();if(!session){gate("Sign in required","Continue through NEXTGEN secure sign-in.");return}
 const{error:ownerError}=await sb.rpc("owner_admin_snapshot");
 if(ownerError){gate(/MFA|AAL2|authenticator/i.test(ownerError.message)?"Authenticator verification required":"Owner access denied",ownerError.message);return}
 await load();
}
async function load(){
 app.innerHTML='<section class="auth"><div class="card"><h2>Loading payment requests…</h2></div></section>';
 const{data,error}=await sb.rpc("list_payment_requests",{p_limit:100});
 if(error){gate("Could not load payment requests",error.message);return}
 rows=Array.isArray(data)?data:[];render();
}
function render(){
 const pending=rows.filter(r=>["created","pending","under_review"].includes(r.status));
 app.innerHTML='<header class="top"><a class="brand" href="../index.html">NEXTGEN</a><nav><a href="index.html">Owner Dashboard</a><a href="roles.html">Role Management</a><a href="account-requests.html">Account Requests</a><a href="payment-requests.html" aria-current="page">Payment Review</a><a href="../account/">User Panel ↗</a><button id="out" class="secondary">Sign out</button></nav></header><section class="hero"><div><span class="eyebrow">OWNER ONLY · MANUAL VERIFICATION</span><h1>Payment Review</h1><p>Verify the provider receipt independently before approving a TXID. Approval activates or renews the matching subscription.</p><span class="tag">MFA-VERIFIED OWNER ACCESS</span></div><div class="orb">৳</div></section><div class="grid"><article class="card"><small>Pending review</small><div class="metric">'+pending.length+'</div></article><article class="card"><small>Approved</small><div class="metric">'+rows.filter(r=>r.status==="paid").length+'</div></article><article class="card"><small>Rejected</small><div class="metric">'+rows.filter(r=>r.status==="failed").length+'</div></article><article class="card"><small>Loaded requests</small><div class="metric">'+rows.length+'</div></article></div><section class="section"><div class="section-head"><div><h2>Payment queue</h2><p class="muted">Latest 100 requests. Transaction references are private and visible only to the verified Owner.</p></div><button id="refresh" class="secondary">Refresh</button></div><div class="table-wrap"><table><thead><tr><th>Account</th><th>Plan / Amount</th><th>Provider / TXID</th><th>Status</th><th>Review</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(r.display_name||"NEXTGEN Member")+'<small>'+esc(r.email||"")+'</small></td><td>'+esc(r.plan_name||r.plan_code)+'<small>'+esc(money(r.amount,r.currency))+'</small></td><td>'+esc(String(r.provider||"").toUpperCase())+'<small>'+esc(r.customer_reference||"No TXID")+'</small></td><td><span class="chip">'+esc(String(r.status||"").toUpperCase())+'</span><small>'+esc(new Date(r.created_at).toLocaleString())+'</small></td><td>'+(["created","pending","under_review"].includes(r.status)?'<div class="inline-actions"><button data-approve="'+esc(r.id)+'">Approve</button><button class="danger" data-reject="'+esc(r.id)+'">Reject</button></div>':('<small>Reviewed '+esc(r.reviewed_at?new Date(r.reviewed_at).toLocaleString():"—")+'</small><small>'+esc(r.reviewer_note||"")+'</small>'))+'</td></tr>').join("")||'<tr><td colspan="5">No payment requests found.</td></tr>'+'</tbody></table></div></section><div class="notice"><strong>Important:</strong> Never approve from the submitted TXID alone. Confirm the transaction in the relevant provider's official merchant/account records. This page does not connect to an automatic bKash/Nagad/Rocket gateway.</div>';
 $("#out").onclick=async()=>{await sb.auth.signOut();gate("Signed out","Sign in again to continue.")};
 $("#refresh").onclick=load;
 document.querySelectorAll("[data-approve]").forEach(b=>b.onclick=()=>review(b.dataset.approve,"approve"));
 document.querySelectorAll("[data-reject]").forEach(b=>b.onclick=()=>review(b.dataset.reject,"reject"));
}
async function review(id,decision){
 const noteText=prompt(decision==="approve"?"Optional verification note (only approve after checking the provider record):":"Reason for rejecting this payment request:");
 if(noteText===null)return;
 if(noteText.length>1000){note("Review note must be 1,000 characters or fewer.");return}
 const{data,error}=await sb.rpc("review_payment_request",{target_request_id:id,decision,review_note:noteText.trim()||null});
 if(error){note(error.message);return}
 note(decision==="approve"?"Payment approved and subscription activated.":"Payment request rejected.");
 await load();
}
init().catch(e=>gate("Payment review unavailable",e.message||"Unexpected error"));
