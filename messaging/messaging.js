import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg=window.NEXTGEN_SUPABASE_CONFIG||{};
const sb=(cfg.url&&cfg.publishableKey)?createClient(cfg.url,cfg.publishableKey):null;
const $=id=>document.getElementById(id);
let user=null,activeConversation=null,activeChannel=null,searchTimer=null;
const toast=(message)=>{const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2800)};
const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
const initials=name=>(name||"U").trim().slice(0,1).toUpperCase();
async function init(){
 if(!cfg.url||!cfg.publishableKey||!sb){$("thread-empty").textContent="NEXTGEN account configuration is missing.";return}
 const {data,error}=await sb.auth.getUser();user=data?.user;
 if(error||!user){$("thread-empty").replaceChildren(node("h2","","Sign in required"),node("p","","Please sign in to use NEXTGEN Messaging."));const a=node("a","back-link","Go to sign in");a.href="../account/auth.html";$("thread-empty").append(a);return}
 await loadConversations();
}
async function searchUsers(){
 const q=$("user-search").value.trim(),root=$("search-results");root.replaceChildren();
 if(q.length<2)return;
 const {data,error}=await sb.rpc("search_direct_message_users",{p_query:q});
 if(error){root.append(node("p","muted","User search is not available yet. The database migration may still be pending."));return}
 if(!data?.length){root.append(node("p","muted","No matching NEXTGEN users found."));return}
 data.forEach(person=>{
  const b=node("button","user-result"),av=node("span","avatar",initials(person.display_name));
  const copy=node("span","person-copy");copy.append(node("strong","",person.display_name),node("small","",person.username?"@"+person.username:"NEXTGEN user"));
  b.append(av,copy);b.type="button";b.onclick=()=>startConversation(person);root.append(b);
 });
}
async function startConversation(person){
 const {data,error}=await sb.rpc("create_direct_conversation",{p_target_user_id:person.user_id});
 if(error){toast("Could not start conversation: "+error.message);return}
 $("user-search").value="";$("search-results").replaceChildren();
 await loadConversations();await openConversation(data,{user_id:person.user_id,display_name:person.display_name,username:person.username});
}
async function loadConversations(){
 const {data,error}=await sb.rpc("list_direct_conversations");
 if(error){$("conversation-list").replaceChildren(node("p","muted","Messaging database is not ready yet. Apply the reviewed migration first."));return}
 const list=$("conversation-list");list.replaceChildren();$("conversation-count").textContent=String(data?.length||0);
 if(!data?.length){list.append(node("p","muted","No conversations yet. Search for a user above to start one."));return}
 data.forEach(item=>{
  const b=node("button","conversation-item"+(activeConversation===item.conversation_id?" active":""));b.type="button";
  b.append(node("span","avatar",initials(item.display_name)));
  const copy=node("span","person-copy");copy.append(node("strong","",item.display_name),node("span","preview",item.last_message||"Start a conversation"));
  b.append(copy);b.onclick=()=>openConversation(item.conversation_id,item);list.append(b);
 });
}
async function openConversation(id,person){
 activeConversation=id;
 if(activeChannel){await sb.removeChannel(activeChannel);activeChannel=null}
 $("thread-empty").hidden=true;$("thread-view").hidden=false;
 $("thread-name").textContent=person.display_name||"NEXTGEN user";
 $("thread-handle").textContent=person.username?"@"+person.username:"Private conversation";
 await loadMessages();
 activeChannel=sb.channel("direct-messages-"+id).on("postgres_changes",{event:"INSERT",schema:"public",table:"direct_messages",filter:"conversation_id=eq."+id},payload=>{
  if(payload.new?.conversation_id===activeConversation)appendMessage(payload.new);
 }).subscribe();
 await loadConversations();
}
function appendMessage(message){
 const root=$("messages");if(root.querySelector('[data-message-id="'+message.id+'"]'))return;
 const item=node("article","message"+(message.sender_id===user.id?" mine":""));item.dataset.messageId=message.id;
 item.append(node("span","",message.body));
 const time=node("time","",new Date(message.created_at).toLocaleString());item.append(time);root.append(item);root.scrollTop=root.scrollHeight;
}
async function loadMessages(){
 const root=$("messages");root.replaceChildren(node("p","muted","Loading messages…"));
 const {data,error}=await sb.from("direct_messages").select("id,conversation_id,sender_id,body,created_at").eq("conversation_id",activeConversation).order("created_at",{ascending:true}).limit(300);
 root.replaceChildren();
 if(error){root.append(node("p","muted","Messages could not be loaded: "+error.message));return}
 if(!data?.length)root.append(node("p","muted","No messages yet. Send the first message."));
 (data||[]).forEach(appendMessage);
}
$("send-form").addEventListener("submit",async event=>{
 event.preventDefault();const body=$("message-input").value.trim();if(!body||!activeConversation)return;
 const button=$("send-button");button.disabled=true;
 const {error}=await sb.from("direct_messages").insert({conversation_id:activeConversation,sender_id:user.id,body});
 button.disabled=false;
 if(error){toast("Message not sent: "+error.message);return}
 $("message-input").value="";
});
$("user-search").addEventListener("input",()=>{clearTimeout(searchTimer);searchTimer=setTimeout(searchUsers,300)});
$("refresh-conversations").onclick=loadConversations;
sb.auth.onAuthStateChange((_event,session)=>{if(!session?.user)location.replace("../account/auth.html")});
init().catch(error=>{console.error(error);toast("Messaging could not be initialized.")});
