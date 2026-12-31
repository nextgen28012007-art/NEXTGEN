import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { uploadNextgenChatImages, deleteAiConversation, startAiConversationLease } from "./ai-image-inputs-v2.js";
import { refreshAiTokenBalance } from "./ai-token-wallet-v2.js";
const cfg=window.NEXTGEN_SUPABASE_CONFIG||{},$=id=>document.getElementById(id);
const sb=createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
let user=null,conversationId=null,busy=false,stopLease=null;
function toast(s){$("toast").textContent=s}
function add(text,role){const el=document.createElement("div");el.className="msg "+role;el.textContent=text;$("messages").append(el);$("messages").scrollTop=$("messages").scrollHeight}
function charge(){const n=$("images").files?.length||0;return n?50+(n-1)*30:20}
function updateCharge(){$("send").textContent="Send · "+charge()+" credits";$("files").textContent=$("images").files?.length?$("images").files.length+" image(s) selected":"No images selected"}
async function balance(){try{await refreshAiTokenBalance(sb,$("balance"))}catch{$("balance").textContent="Credit balance unavailable"}}
async function history(){const {data,error}=await sb.from("ai_conversations").select("id,title").eq("user_id",user.id).order("updated_at",{ascending:false}).limit(25);if(error){toast("Could not load chat history.");return}$("history").replaceChildren();for(const row of data||[]){const b=document.createElement("button");b.className="hist";b.textContent=row.title||"New chat";b.onclick=()=>openChat(row.id);$("history").append(b)}}
async function openChat(id){const {data:rows,error}=await sb.from("ai_messages").select("role,content").eq("conversation_id",id).eq("user_id",user.id).order("created_at");if(error){toast("Could not open chat.");return}if(stopLease)stopLease();conversationId=id;stopLease=startAiConversationLease(sb,id);$("messages").replaceChildren();for(const row of rows||[])add(row.content,row.role==="user"?"user":"assistant")}
async function ensureChat(text){if(conversationId)return conversationId;const title=text.replace(/\s+/g," ").slice(0,72)||"New chat";const {data,error}=await sb.from("ai_conversations").insert({user_id:user.id,title}).select("id").single();if(error)throw error;conversationId=data.id;stopLease=startAiConversationLease(sb,conversationId);return data.id}
async function send(e){e.preventDefault();const text=$("prompt").value.trim(),files=Array.from($("images").files||[]);if(busy||(!text&&!files.length))return;if(files.length>4){toast("Choose up to four images.");return}if(files.some(f=>f.size>1024*1024)){toast("Each image must be 1 MB or smaller.");return}busy=true;$("send").disabled=true;toast("");try{const id=await ensureChat(text||"Image question");const {data:message,error}=await sb.from("ai_messages").insert({conversation_id:id,user_id:user.id,role:"user",content:text||"Please inspect the attached image(s)."}).select("id").single();if(error)throw error;if(files.length)await uploadNextgenChatImages(sb,files,id,message.id);add(text||"Please inspect the attached image(s).","user");$("prompt").value="";$("images").value="";updateCharge();const pending=document.createElement("div");pending.className="msg assistant";pending.textContent="Thinking…";$("messages").append(pending);const {data,error:invokeError}=await sb.functions.invoke("nextgen-ai-chat-v2",{body:{conversation_id:id}});pending.remove();if(invokeError||!data?.answer)throw new Error(data?.error||invokeError?.message||"AI request failed");add(data.answer,"assistant");await balance();await history()}catch(err){toast(err.message||"Request failed. Check the chat history before retrying.");await balance()}finally{busy=false;$("send").disabled=false}}
$("composer").addEventListener("submit",send);$("images").addEventListener("change",updateCharge);
$("newChat").onclick=()=>{if(stopLease)stopLease();conversationId=null;$("messages").replaceChildren();toast("");$("prompt").focus()};
$("deleteChat").onclick=async()=>{if(!conversationId)return;$("deleteChat").disabled=true;try{await deleteAiConversation(sb,conversationId);if(stopLease)stopLease();conversationId=null;$("messages").replaceChildren();await history();toast("Conversation deleted.")}catch(e){toast(e.message)}finally{$("deleteChat").disabled=false}};
async function start(){if(!cfg.url||!cfg.publishableKey)throw new Error("Supabase configuration is missing.");const {data,error}=await sb.auth.getUser();if(error||!data.user){location.href="../account/auth.html?next=ai";return}user=data.user;await Promise.all([balance(),history()])}
start().catch(e=>toast(e.message));

// Leaving the AI module explicitly closes the current conversation before navigation.
$("backToPlatform").addEventListener("click",async e=>{
  e.preventDefault();
  const link=e.currentTarget;
  const destination=link.href;
  if(!conversationId){location.href=destination;return;}
  link.setAttribute("aria-disabled","true");
  try{
    if(stopLease){stopLease();stopLease=null;}
    await deleteAiConversation(sb,conversationId);
    conversationId=null;
    location.href=destination;
  }catch(error){
    link.removeAttribute("aria-disabled");
    toast(error.message||"The chat could not be safely closed. Please try again.");
    if(conversationId&&!stopLease)stopLease=startAiConversationLease(sb,conversationId);
  }
});
