const cfg=window.NEXTGEN_USER_PANEL_CONFIG||{},$=s=>document.querySelector(s);
let db,user,section=new URLSearchParams(location.search).get("section")||"feed",offset=0,hasMore=true,loading=false,searchText="",typeFilter="all";
const pageSize=25,titles={feed:"Community Feed",topics:"Topics & Q&A",discover:"Discover Posts",activity:"My Activity",groups:"Groups"};
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const say=(m,ok=false)=>{const x=$("#community-status");if(!x)return;x.textContent=m;x.className="community-status"+(ok?" ok":"");};
const authorLabel=()=>String(user.user_metadata?.display_name||user.email?.split("@")[0]||"NEXTGEN Member").slice(0,40);
async function init(){
 if(!cfg.supabaseUrl||!cfg.supabasePublishableKey)throw Error("NEXTGEN configuration missing.");
 const{createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.0/+esm");
 db=createClient(cfg.supabaseUrl,cfg.supabasePublishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 const{data,error}=await db.auth.getSession();if(error)throw error;if(!data.session){location.replace("../../auth.html");return;}
 const{data:verified,error:ve}=await db.auth.getUser();if(ve||!verified.user){location.replace("../../auth.html");return;}user=verified.user;
 const{data:assurance,error:ae}=await db.auth.getAuthenticatorAssuranceLevel();if(ae)throw ae;if(assurance.nextLevel==="aal2"&&assurance.currentLevel!=="aal2"){location.replace("../../auth.html");return;}
 $("#account-toggle").onclick=()=>$("#account-menu").hidden=!$("#account-menu").hidden;
 $("#sign-out").onclick=async()=>{const{error}=await db.auth.signOut();if(error)throw error;location.replace("../../auth.html");};
 $("#global-search").onsubmit=e=>{e.preventDefault();location.href="../../search/?q="+encodeURIComponent(new FormData(e.currentTarget).get("q")||"");};
 $("#community-title").textContent=titles[section]||titles.feed;
 $("#community-nav").innerHTML=Object.entries(titles).map(([key,label])=>'<a href="?section='+key+'" class="'+(key===section?"active":"")+'">'+label+'</a>').join("");
 if(section==="groups"){groups();return;}
 await load(true);
}
function filters(){
 const discover=section==="discover";
 return '<div class="community-filters"><label>Search posts<input id="community-filter" type="search" maxlength="80" placeholder="Search discussions and questions" value="'+esc(searchText)+'"></label>'+(discover?'<label>Type<select id="community-type"><option value="all">All types</option><option value="discussion">Discussion</option><option value="question">Question</option><option value="study">Study</option><option value="project">Project</option></select></label>':"")+'<button type="button" id="community-search">Search</button></div>';
}
async function load(reset=false){
 if(loading)return;loading=true;
 if(reset){offset=0;hasMore=true;$("#community-content").innerHTML="Loading community posts…";}
 const host=$("#community-content");
 if(reset)host.innerHTML=(section==="feed"||section==="topics"?composer():"")+filters()+'<div id="community-post-list"></div><div id="community-load-more"></div>';
 const list=$("#community-post-list");if(!list){loading=false;return;}
 const query=$("#community-filter");if(query)query.value=searchText;
 const type=$("#community-type");if(type)type.value=typeFilter;
 const start=offset;
 try{
  let q=db.from("community_posts").select("id,user_id,author_label,post_type,body,created_at,community_comments(id,user_id,author_label,body,created_at),community_reactions(user_id)").order("created_at",{ascending:false}).range(start,start+pageSize-1);
  if(section==="activity")q=q.eq("user_id",user.id);
  if(section==="topics")q=q.in("post_type",["question","discussion"]);
  if(section==="discover"&&typeFilter!=="all")q=q.eq("post_type",typeFilter);
  if(searchText)q=q.ilike("body","%"+searchText.replace(/[%_]/g,"\\$&")+"%");
  const{data,error}=await q;if(error)throw error;
  const rows=data||[];hasMore=rows.length===pageSize;offset+=rows.length;
  const html=rows.map(post).join("");
  if(reset)list.innerHTML=html||'<div class="community-empty">No matching community posts found.</div>';else list.insertAdjacentHTML("beforeend",html);
  const more=$("#community-load-more");more.innerHTML=hasMore?'<button type="button" id="community-more">Load more</button>':"";
  host.onsubmit=submit;host.onclick=actions;
  const searchButton=$("#community-search");if(searchButton)searchButton.onclick=()=>{searchText=$("#community-filter").value.trim().slice(0,80);typeFilter=$("#community-type")?.value||"all";load(true);};
  const searchInput=$("#community-filter");if(searchInput)searchInput.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();searchButton.click();}};
  if(!rows.length&&reset)say("No posts match these filters.");
 }catch(err){say(err.message||"Community posts could not be loaded.");if(reset)list.innerHTML='<div class="community-empty">Posts are temporarily unavailable. Please try again.</div>';}
 finally{loading=false;}
}
function composer(){
 return '<form id="community-form" class="community-form"><h2>Start a discussion</h2><label>Post type<select name="post_type"><option value="discussion">Discussion</option><option value="question">Question / Q&A</option><option value="study">Study</option><option value="project">Project</option></select></label><label>Your post<textarea name="body" maxlength="1200" required placeholder="Share a question or discussion…"></textarea></label><div class="community-actions"><button>Publish</button></div></form>';
}
function post(p){
 const cs=p.community_comments||[],rs=p.community_reactions||[],mine=rs.some(r=>r.user_id===user.id);
 return '<article class="community-post" data-post="'+esc(p.id)+'"><div class="community-meta">'+esc(p.author_label||"NEXTGEN Member")+' · '+esc(p.post_type)+' · '+new Date(p.created_at).toLocaleString()+'</div><p>'+esc(p.body)+'</p><div class="community-actions"><button class="soft" data-react aria-pressed="'+mine+'">'+(mine?"Unlike":"Like")+' · '+rs.length+'</button><button class="soft" data-toggle-comments>Comments · '+cs.length+'</button>'+(p.user_id===user.id?'<button class="soft" data-edit-post>Edit</button><button class="soft" data-delete-post>Delete</button>':'<button class="soft" data-report-post>Report</button>')+'</div><div data-edit-box hidden><form data-edit-form><label>Edit post<textarea name="body" maxlength="1200" required>'+esc(p.body)+'</textarea></label><div class="community-actions"><button>Save edit</button><button type="button" class="soft" data-cancel-edit>Cancel</button></div></form></div><div data-report-box hidden><form data-report-form><label>Reason<select name="reason"><option value="spam">Spam</option><option value="harassment">Harassment</option><option value="misinformation">Misinformation</option><option value="other">Other</option></select></label><label>Details (optional)<textarea name="details" maxlength="500"></textarea></label><div class="community-actions"><button>Submit report</button><button type="button" class="soft" data-cancel-report>Cancel</button></div></form></div><div data-comments hidden>'+(cs.map(c=>'<div class="community-comment"><div class="community-meta">'+esc(c.author_label||"Member")+' · '+new Date(c.created_at).toLocaleString()+'</div><p>'+esc(c.body)+'</p>'+(c.user_id===user.id?'<button class="soft" data-delete-comment="'+esc(c.id)+'">Delete comment</button>':'')+'</div>').join("")||'<p class="community-meta">No comments yet.</p>')+'<form data-comment-form class="community-form"><label>Add a comment<textarea name="body" maxlength="300" required></textarea></label><div class="community-actions"><button>Comment</button></div></form></div></article>';
}
async function submit(e){
 const f=e.target.closest("#community-form");
 if(f){e.preventDefault();const body=f.elements.body.value.trim();if(!body||body.length>1200){say("Post must contain 1–1,200 characters.");return;}const b=f.querySelector("button");b.disabled=true;try{const{error}=await db.from("community_posts").insert({user_id:user.id,author_label:authorLabel(),post_type:f.elements.post_type.value,body});if(error)throw error;say("Post published.",true);await load(true);}catch(err){say(err.message||"Post could not be published.");}finally{b.disabled=false;}return;}
 const edit=e.target.closest("[data-edit-form]");
 if(edit){e.preventDefault();const p=edit.closest("[data-post]"),body=edit.elements.body.value.trim(),b=edit.querySelector("button");if(!body||body.length>1200){say("Post must contain 1–1,200 characters.");return;}b.disabled=true;try{const{error}=await db.from("community_posts").update({body,updated_at:new Date().toISOString()}).eq("id",p.dataset.post).eq("user_id",user.id);if(error)throw error;say("Post updated.",true);await load(true);}catch(err){say(err.message||"Post could not be updated.");b.disabled=false;}return;}
 const report=e.target.closest("[data-report-form]");
 if(report){e.preventDefault();const p=report.closest("[data-post]"),b=report.querySelector("button");b.disabled=true;try{const existing=await db.from("community_reports").select("id").eq("post_id",p.dataset.post).eq("reporter_id",user.id).limit(1).maybeSingle();if(existing.error)throw existing.error;if(existing.data){say("You have already reported this post.");return;}const{error}=await db.from("community_reports").insert({post_id:p.dataset.post,reporter_id:user.id,reason:report.elements.reason.value,details:report.elements.details.value.trim()||null});if(error)throw error;say("Report submitted for review.",true);p.querySelector("[data-report-box]").hidden=true;p.querySelector("[data-report-post]").disabled=true;}catch(err){say(err.message||"Report could not be submitted.");}finally{b.disabled=false;}return;}
 const cf=e.target.closest("[data-comment-form]");
 if(cf){e.preventDefault();const p=cf.closest("[data-post]"),body=cf.elements.body.value.trim(),b=cf.querySelector("button");if(!body||body.length>300){say("Comment must contain 1–300 characters.");return;}b.disabled=true;try{const{error}=await db.from("community_comments").insert({post_id:p.dataset.post,user_id:user.id,author_label:authorLabel(),body});if(error)throw error;say("Comment added.",true);await load(true);}catch(err){say(err.message||"Comment could not be added.");}finally{b.disabled=false;}}
}
async function actions(e){
 if(e.target.closest("#community-more")){await load(false);return;}
 const p=e.target.closest("[data-post]");if(!p)return;
 if(e.target.closest("[data-toggle-comments]")){const box=p.querySelector("[data-comments]");box.hidden=!box.hidden;return;}
 if(e.target.closest("[data-edit-post]")){p.querySelector("[data-edit-box]").hidden=false;return;}
 if(e.target.closest("[data-cancel-edit]")){p.querySelector("[data-edit-box]").hidden=true;return;}
 if(e.target.closest("[data-report-post]")){p.querySelector("[data-report-box]").hidden=false;return;}
 if(e.target.closest("[data-cancel-report]")){p.querySelector("[data-report-box]").hidden=true;return;}
 const react=e.target.closest("[data-react]");
 if(react){react.disabled=true;try{const{data,error}=await db.from("community_reactions").select("post_id").eq("post_id",p.dataset.post).eq("user_id",user.id).maybeSingle();if(error)throw error;const r=data?await db.from("community_reactions").delete().eq("post_id",p.dataset.post).eq("user_id",user.id):await db.from("community_reactions").insert({post_id:p.dataset.post,user_id:user.id});if(r.error)throw r.error;await load(true);}catch(err){say(err.message||"Reaction could not be saved.");react.disabled=false;}return;}
 const del=e.target.closest("[data-delete-post]");
 if(del){if(!confirm("Delete your community post?"))return;const{error}=await db.from("community_posts").delete().eq("id",p.dataset.post).eq("user_id",user.id);if(error){say(error.message);return;}say("Post deleted.",true);await load(true);return;}
 const dc=e.target.closest("[data-delete-comment]");
 if(dc){const{error}=await db.from("community_comments").delete().eq("id",dc.dataset.deleteComment).eq("user_id",user.id);if(error){say(error.message);return;}say("Comment deleted.",true);await load(true);}
}
function groups(){
 $("#community-content").innerHTML='<div class="community-empty"><h2>Groups are not enabled yet</h2><p>The verified database currently has no group or membership tables. Group creation, joining and membership management remain unavailable until an approved backend schema and tenant-safe RLS policies exist.</p><p><a href="?section=discover">Explore community posts</a></p></div>';
}
init().catch(e=>{console.error(e);say(e.message||"Community workspace could not load.");$("#community-content").innerHTML='<div class="community-empty">Community is temporarily unavailable. Please refresh.</div>';});
