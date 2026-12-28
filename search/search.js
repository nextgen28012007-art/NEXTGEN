(()=>{
"use strict";
const catalog=[
["NEXTGEN AI","AI Chat, assistant, artificial intelligence, chatbot, প্রশ্ন, উত্তর","../ai/chat.html","AI"],
["NEXTGEN Tools","PDF merge split compress convert image text calculator QR code barcode password color picker","../tools/","Tools"],
["Business","online store products inventory stock orders customers invoice sales reports","../business/","Business"],
["Education","class diploma engineering video lessons notes PDF courses MCQ exam quiz results study plan","../education/","Education"],
["Design","logo poster banner thumbnail social media brand kit templates color palette image editor","../design/","Design"],
["Developer","HTML CSS JavaScript editor live preview JSON formatter API tester SQL Python coding","../developer/","Developer"],
["Community","posts discussions comments groups questions answers profiles follow report","../community/","Community"],
["Account & Dashboard","profile personal information privacy settings files projects courses orders notifications","../account/","Account"],
["Subscription Management","free pro business plan pricing billing payment bKash Nagad Rocket transaction ID","../payments/","Payments"],
["Admin Panel","users roles permissions courses AI provider settings payment review audit logs","../admin/","Admin"],
["PDF Tools","merge PDF split PDF compress PDF rotate PDF watermark protect PDF","../tools/","Tools"],
["Image Tools","image compressor converter resize crop background remover WebP","../tools/","Tools"],
["Text Tools","word counter character counter case converter text formatter compare","../tools/","Tools"],
["Calculation Tools","age calculator date calculator percentage calculator scientific calculator unit converter","../tools/","Tools"],
["Diploma Engineering","polytechnic diploma semester engineering video classes notes","../education/","Education"],
["Payment Instructions","bKash Nagad Rocket payment number transaction ID verification","../payments/","Payments"],
["My Profile","account profile personal information settings","../profile/","Account"],
["AI Research","research question explainer AI tutor","../ai/chat.html","AI"]
];
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
const normalize=s=>String(s||"").normalize("NFKC").replace(/[\u200B-\u200D\uFEFF]/g,"").trim();
const fold=s=>normalize(s).toLocaleLowerCase();
let client=null,sequence=0;
function renderCatalog(query){
 const root=$("results");root.replaceChildren();
 if(!query){$("summary").textContent="Enter a keyword to search across NEXTGEN modules and available features.";return}
 const terms=fold(query).split(/\s+/).filter(Boolean);
 const scored=catalog.map(item=>{
  const title=fold(item[0]),desc=fold(item[1]),all=title+" "+desc+" "+fold(item[3]);let score=0;
  for(const term of terms){if(title===term)score+=12;else if(title.includes(term))score+=8;if(desc.includes(term))score+=4;if(all.includes(term))score+=2;}
  return{item,score};
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
 $("summary").textContent=scored.length?scored.length+" matching platform results":"No exact match found. Try a shorter or different keyword.";
 if(!scored.length){const p=document.createElement("p");p.className="empty";p.textContent="No matching item is currently listed in NEXTGEN. This search covers the platform’s published modules and feature catalogue; it does not search the open web or private user files.";root.append(p);return}
 for(const {item} of scored){
  const a=document.createElement("a");a.className="result";a.href=item[2];
  const small=document.createElement("small");small.textContent=item[3];
  const strong=document.createElement("strong");strong.textContent=item[0];
  const p=document.createElement("p");p.textContent=item[1].split(",").slice(0,5).join(" · ");
  a.append(small,strong,p);root.append(a);
 }
}
function isSafeHistoryQuery(query){
 const value=normalize(query);
 if(value.includes("@"))return false;
 if(/^[+()\\d\\s.-]{7,}$/.test(value))return false;
 return value.length>=2&&value.length<=80;
}
async function loadSearchHistory(){
 const list=$("historyList"),summary=$("historySummary"),clear=$("clearHistory");
 if(!list||!summary)return;
 list.replaceChildren();
 list.hidden=false;
 list.style.display="grid";
 if(!client){summary.textContent="Search history is unavailable until the secure service loads.";const empty=document.createElement("p");empty.className="history-empty";empty.textContent="Sign in to view private search history.";list.append(empty);if(clear)clear.disabled=true;return}
 try{
  const {data:sessionData,error:sessionError}=await client.auth.getSession();
  if(sessionError)throw sessionError;
  if(!sessionData?.session){summary.textContent="Sign in to save and view your private search history.";const empty=document.createElement("p");empty.className="history-empty";empty.textContent="Sign in to view your recent searches.";list.append(empty);if(clear)clear.disabled=true;return}
  if(clear)clear.disabled=false;
  const {data,error}=await client.from("profile_search_history").select("id,search_query,created_at").order("created_at",{ascending:false}).limit(20);
  if(error)throw error;
  if(!data?.length){summary.textContent="No recent searches yet.";const empty=document.createElement("p");empty.className="history-empty";empty.textContent="Your recent searches will appear here.";list.append(empty);return}
  summary.textContent="Your latest 20 searches are saved privately to your account.";
  for(const item of data){
   const row=document.createElement("div");row.className="history-item";
   const run=document.createElement("button");run.type="button";run.className="history-run";run.textContent=item.search_query;
   run.addEventListener("click",()=>{$("query").value=item.search_query;$("searchForm").requestSubmit();});
   const remove=document.createElement("button");remove.type="button";remove.className="history-delete";remove.textContent="Delete";
   remove.setAttribute("aria-label","Delete search "+item.search_query);
   remove.addEventListener("click",async()=>{
    remove.disabled=true;
    const {error:deleteError}=await client.from("profile_search_history").delete().eq("id",item.id);
    if(deleteError){remove.disabled=false;summary.textContent=deleteError.message;return}
    await loadSearchHistory();
   });
   row.append(run,remove);list.append(row);
  }
 }catch(error){summary.textContent=error?.message||"Could not load search history."}
}
async function saveSearchHistory(query){
 if(!client||!isSafeHistoryQuery(query))return;
 try{
  const {data:sessionData}=await client.auth.getSession();
  if(!sessionData?.session)return;
  const {error}=await client.from("profile_search_history").insert({user_id:sessionData.session.user.id,search_query:query});
  if(error)throw error;
  await loadSearchHistory();
 }catch(error){
  const summary=$("historySummary");
  if(summary)summary.textContent="Search worked, but history could not be saved: "+(error?.message||"Please try again.");
 }
}
async function clearSearchHistory(){
 if(!client)return;
 const button=$("clearHistory");if(button)button.disabled=true;
 try{
  const {data:sessionData,error:sessionError}=await client.auth.getSession();
  if(sessionError)throw sessionError;
  if(!sessionData?.session)return;
  const {error}=await client.from("profile_search_history").delete().eq("user_id",sessionData.session.user.id);
  if(error)throw error;
  await loadSearchHistory();
 }catch(error){
  $("historySummary").textContent=error?.message||"Could not delete search history.";
 }finally{if(button)button.disabled=false}
}
function renderAccountResults(rows){
 const root=$("accounts");root.replaceChildren();
 if(!rows?.length){
  $("accountSummary").textContent="No accounts found. Try another username, display name or NEXTGEN ID.";
  const actions=document.createElement("div");actions.className="account-empty-actions";
  const again=document.createElement("button");again.type="button";again.textContent="Search Again";again.addEventListener("click",()=>{$("query").focus();$("query").select();});
  const create=document.createElement("a");create.href="../account/register/";create.textContent="Create a NEXTGEN account";
  actions.append(again,create);root.append(actions);
  return;
 }
 $("accountSummary").textContent=rows.length+" matching account"+(rows.length===1?"":"s")+" (maximum 20). Exact matches appear first.";
 for(const row of rows){
  const card=document.createElement("article");card.className="account-result";
  const name=document.createElement("strong");name.textContent=row.display_name||row.username||"NEXTGEN Member";
  const username=document.createElement("small");username.textContent=row.username?"@"+row.username:"Username not set";
  const id=document.createElement("small");id.textContent=row.nextgen_id||"NEXTGEN ID unavailable";
  card.append(name,username,id);root.append(card);
 }
}
async function searchAccounts(query,run){
 const summary=$("accountSummary"),root=$("accounts");root.replaceChildren();
 if(query.length<2){summary.textContent="Enter at least 2 characters to search accounts.";return}
 if(!client){summary.textContent="Account search is unavailable because the secure search service did not load.";return}
 try{
  const {data:sessionData,error:sessionError}=await client.auth.getSession();
  if(run!==sequence)return;
  if(sessionError)throw sessionError;
  if(!sessionData?.session){summary.textContent="Sign in to search NEXTGEN accounts. Account details are not exposed to signed-out visitors.";const link=document.createElement("a");link.href="../account/auth.html";link.textContent="Sign in";root.append(link);return}
  summary.textContent="Searching NEXTGEN accounts…";
  const {data,error}=await client.rpc("search_nextgen_users",{p_query:query});
  if(run!==sequence)return;
  if(error)throw error;
  renderAccountResults(data||[]);
  await saveSearchHistory(query);
 }catch(error){
  if(run!==sequence)return;
  summary.textContent=error?.message||"Account search could not be completed. Please try again.";
 }
}
async function render(){
 const query=normalize($("query").value),run=++sequence;
 renderCatalog(query);
 await searchAccounts(query,run);
}
function initialize(){
 const cfg=window.NEXTGEN_SUPABASE_CONFIG||{},sdk=window.supabase;
 if(typeof sdk?.createClient==="function"&&cfg.url&&cfg.publishableKey){
  client=sdk.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 }
 $("searchForm").addEventListener("submit",event=>{
  event.preventDefault();const q=normalize($("query").value);
  history.replaceState(null,"","?q="+encodeURIComponent(q));render();
 });
 $("clearHistory")?.addEventListener("click",clearSearchHistory);
 $("query").value=params.get("q")||"";
 loadSearchHistory();
 render();
}
initialize();
})();