import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.0/+esm";
const config=window.NEXTGEN_USER_PANEL_CONFIG||{},db=createClient(config.supabaseUrl,config.supabasePublishableKey),$=s=>document.querySelector(s),list=$("#friend-list");
let me,tab="incoming",peopleQuery="",offset=0,hasMore=false,loading=false;
const PAGE_SIZE=50;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const say=m=>{$("#friend-status").textContent=m;};
function renderCounts(row={}){const values={friends:row.friends??0,incoming:row.incoming_requests??0,followers:row.followers??0,following:row.following??0,blocked:row.blocked??0};for(const[k,v]of Object.entries(values)){const node=$("#count-"+k);if(node)node.textContent=Number(v).toLocaleString();}const button=document.querySelector('[data-tab="incoming"]');if(button)button.textContent="Requests"+(values.incoming?" ("+values.incoming+")":"");}
async function refreshCounts(){const{data,error}=await db.rpc("get_social_counts");if(error)throw error;renderCounts(Array.isArray(data)?data[0]||{}:data||{});}
function setTab(next){tab=next;offset=0;hasMore=false;$("#friend-tabs").querySelectorAll("[data-tab]").forEach(b=>{const active=b.dataset.tab===tab;b.classList.toggle("selected",active);b.setAttribute("aria-selected",String(active));});}
function renderError(message){list.innerHTML='<div class="empty"><p>'+esc(message)+'</p><button type="button" class="secondary" id="retry-friends">Try again</button></div>';$("#retry-friends").addEventListener("click",load);}
function link(p){return "../profile/member.html?username="+encodeURIComponent(p.username||p.display_name||"");}
function card(p,actions){return '<article class="post-card" data-user="'+esc(p.user_id)+'"><div class="post-head"><span class="avatar" aria-hidden="true">'+esc((p.display_name||"N").slice(0,1).toUpperCase())+'</span><div><a href="'+link(p)+'"><strong>'+esc(p.display_name||"NEXTGEN Member")+'</strong></a><div class="post-meta">'+(p.username?"@"+esc(p.username):"NEXTGEN member")+'</div></div></div><div class="friends-card-actions">'+actions+'</div></article>';}
async function load(append=false){
 if(loading)return;loading=true;
 if(!append){offset=0;hasMore=false;list.innerHTML='<div class="loading" role="status">Loading…</div>';}
 say("");
 try{
  if(tab==="find")return await findPeople(append);
  if(tab==="incoming"||tab==="sent")return await loadRequests(append);
  const{data,error}=await db.rpc("list_social_people",{p_list:tab,p_limit:PAGE_SIZE,p_offset:offset});
  if(error)throw error;
  const rows=data||[];hasMore=rows.length===PAGE_SIZE;renderPeople(rows,append);
 }catch(err){console.error("Friends list load failed",err);if(append)say(err.message||"More results could not be loaded.");else renderError(err.message||"This list could not be loaded.");}
 finally{loading=false;renderLoadMore();}
}
function renderLoadMore(){
 const old=$("#load-more-friends");if(old)old.remove();if(!hasMore)return;
 const b=document.createElement("button");b.id="load-more-friends";b.type="button";b.className="secondary";b.textContent="Load more";
 b.addEventListener("click",async()=>{b.disabled=true;b.textContent="Loading…";offset+=PAGE_SIZE;await load(true);});
 (tab==="find"?$("#people-results"):list)?.append(b);
}
async function loadRequests(append=false){
 const{data,error}=await db.rpc("list_social_requests",{p_direction:tab==="incoming"?"incoming":"outgoing",p_limit:PAGE_SIZE,p_offset:offset});
 if(error)throw error;const rows=data||[];hasMore=rows.length===PAGE_SIZE;
 if(!rows.length&&!append){list.innerHTML='<div class="empty">'+(tab==="incoming"?"You have no pending friend requests.":"You have not sent any pending requests.")+'</div>';return;}
 const html=rows.map(r=>card(r,tab==="incoming"?'<button class="primary" data-action="accept" data-request="'+esc(r.request_id)+'">Accept</button><button class="secondary" data-action="decline" data-request="'+esc(r.request_id)+'">Decline</button>':'<button class="secondary" data-action="cancel" data-request="'+esc(r.request_id)+'">Cancel request</button>')).join("");
 if(append)list.insertAdjacentHTML("beforeend",html);else list.innerHTML=html;
}
async function findPeople(append=false){
 if(!$("#find-people-form")){
  list.innerHTML='<form id="find-people-form" class="friends-search"><input name="q" minlength="2" maxlength="40" required placeholder="Search by name or username" value="'+esc(peopleQuery)+'" aria-label="Search people"><button class="primary" type="submit">Search people</button></form><div id="people-results" class="friends-sublist"></div>';
 }
 const results=$("#people-results");
 if(!append)results.innerHTML="";
 if(peopleQuery.length<2){results.innerHTML='<div class="empty">Enter at least 2 characters to find people.</div>';hasMore=false;return;}
 if(!append)results.innerHTML='<div class="loading">Searching people…</div>';
 const{data,error}=await db.rpc("search_social_users_page",{p_query:peopleQuery,p_limit:PAGE_SIZE,p_offset:offset});
 if(error)throw error;
 const rows=data||[];hasMore=rows.length===PAGE_SIZE;
 if(!rows.length&&!append){results.innerHTML='<div class="empty">No matching people found.</div>';return;}
 const html=rows.map(p=>{
  let friend=p.friendship_status==="friends"?'<span class="post-meta">Friends</span>':p.friendship_status==="request_sent"?'<span class="post-meta">Request sent</span>':p.friendship_status==="request_received"?'<span class="post-meta">Request received — respond in Requests</span>':'<button class="primary" data-action="add">Add Friend</button>';
  const follow='<button class="secondary" data-action="follow" data-following="'+String(!!p.is_following)+'">'+(p.is_following?"Unfollow":"Follow")+'</button>';
  return card(p,friend+follow+'<button class="secondary" data-action="message">Message</button><button class="secondary" data-action="block">Block</button>');
 }).join("");
 if(append)results.insertAdjacentHTML("beforeend",html);else results.innerHTML=html;
}
function renderPeople(rows,append=false){if(!rows.length&&!append){const empty={friends:"You have not added any friends yet.",followers:"You do not have followers yet.",following:"You are not following anyone yet.",blocked:"You have no blocked accounts."};list.innerHTML='<div class="empty">'+(empty[tab]||"Nothing to show here yet.")+'</div>';return;}const html=rows.map(p=>{const actions=tab==="blocked"?'<button class="secondary" data-action="unblock">Unblock</button>':tab==="friends"?'<button class="secondary" data-action="message">Message</button><button class="secondary" data-action="remove">Remove friend</button>':tab==="following"?'<button class="secondary" data-action="unfollow">Unfollow</button>':'<span class="post-meta">Follows you</span>';return card(p,actions);}).join("");if(append)list.insertAdjacentHTML("beforeend",html);else list.innerHTML=html;if(tab==="blocked")say("Unblocking does not restore a friendship. The database enforces a 16-hour re-block cooldown.");}
async function runAction(button){const cardNode=button.closest("[data-user]"),id=cardNode?.dataset.user,action=button.dataset.action,requestId=button.dataset.request;button.disabled=true;try{
 if(action==="accept"||action==="decline"){const{error}=await db.from("social_friend_requests").update({status:action==="accept"?"accepted":"rejected"}).eq("id",requestId);if(error)throw error;}
 else if(action==="cancel"){const{error}=await db.from("social_friend_requests").delete().eq("id",requestId);if(error)throw error;}
 else if(action==="add"){const{error}=await db.from("social_friend_requests").insert({requester_id:me,recipient_id:id,status:"pending"});if(error)throw error;}
 else if(action==="remove"){if(!confirm("Remove this person from your friends?")){button.disabled=false;return;}const{error}=await db.from("social_friend_requests").delete().eq("status","accepted").or("and(requester_id.eq."+me+",recipient_id.eq."+id+"),and(requester_id.eq."+id+",recipient_id.eq."+me+")");if(error)throw error;}
 else if(action==="follow"||action==="unfollow"){const add=action==="follow"&&button.dataset.following!=="true";const result=add?await db.from("user_follows").insert({follower_id:me,following_id:id}):await db.from("user_follows").delete().eq("follower_id",me).eq("following_id",id);if(result.error)throw result.error;}
 else if(action==="block"){if(!confirm("Block this account? Existing social connections with this person will be removed.")){button.disabled=false;return;}const{error}=await db.from("user_blocks").insert({blocker_id:me,blocked_id:id});if(error)throw error;}
 else if(action==="unblock"){const{error}=await db.from("user_blocks").delete().eq("blocker_id",me).eq("blocked_id",id);if(error)throw error;}
 else if(action==="message"){const{data,error}=await db.rpc("create_direct_conversation",{p_target_user_id:id});if(error)throw error;location.href="../messaging/?conversation="+encodeURIComponent(data);return;}
 await refreshCounts();say(action==="unblock"?"Account unblocked. Friendship is not restored automatically.":"Your network has been updated.");await load();
 }catch(err){console.error("Friends action failed",err);say(err.message||"This action could not be completed.");button.disabled=false;}}
async function init(){if(!config.supabaseUrl||!config.supabasePublishableKey)throw Error("NEXTGEN public configuration is missing.");const{data:{session},error}=await db.auth.getSession();if(error)throw error;if(!session){location.replace("../auth.html");return;}me=session.user.id;
 $("#friend-tabs").addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(!b)return;setTab(b.dataset.tab);load();});
 list.addEventListener("submit",e=>{const f=e.target.closest("#find-people-form");if(!f)return;e.preventDefault();peopleQuery=f.elements.q.value.trim();offset=0;hasMore=false;load();});
 list.addEventListener("click",e=>{const b=e.target.closest("button[data-action]");if(b)runAction(b);});
 await refreshCounts();await load();
 const channel=db.channel("friends-network-"+me).on("postgres_changes",{event:"*",schema:"public",table:"social_friend_requests"},()=>{refreshCounts().catch(console.warn);if(tab!=="find"){offset=0;load();}}).on("postgres_changes",{event:"*",schema:"public",table:"user_follows"},()=>{refreshCounts().catch(console.warn);if(tab!=="find")load();}).on("postgres_changes",{event:"*",schema:"public",table:"user_blocks"},()=>{refreshCounts().catch(console.warn);if(tab!=="find")load();}).subscribe();
 window.addEventListener("pagehide",()=>db.removeChannel(channel),{once:true});
}
init().catch(err=>{console.error("Friends initialization failed",err);renderError(err.message||"Friends could not be loaded.");});