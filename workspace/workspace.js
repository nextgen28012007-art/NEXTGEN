import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm";
const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const $ = (id) => document.getElementById(id);
let db, user, submitting = false, editingNoteId = null;
function say(message) { $("toast").textContent = message; $("toast").classList.add("show"); clearTimeout(say.timer); say.timer = setTimeout(() => $("toast").classList.remove("show"), 2800); }
function setStatus(message) { $("status").textContent = message; }
function safeButton(label, cls, handler) { const b = document.createElement("button"); b.type = "button"; b.textContent = label; if (cls) b.className = cls; b.addEventListener("click", handler); return b; }
function empty(container, message) { const p = document.createElement("p"); p.className = "empty"; p.textContent = message; container.replaceChildren(p); }
function itemCard(title, description) { const card = document.createElement("div"); card.className = "item"; const main = document.createElement("div"); main.className = "item-main"; const h = document.createElement("div"); h.className = "item-title"; h.textContent = title; main.append(h); if (description) { const d = document.createElement("div"); d.className = "item-meta"; d.textContent = description; main.append(d); } card.append(main); return {card}; }
function showError(message, error) { console.error(message, error); say(message); }
async function loadTasks() {
 const {data,error}=await db.from("user_workspace_items").select("id,title,item_data,created_at").eq("user_id",user.id).eq("module_code","general").eq("item_type","project").order("created_at",{ascending:false}).limit(100);
 if(error) throw error;
 const list=$("taskList"); list.replaceChildren(); const tasks=(data||[]).filter(x=>x.item_data?.kind==="task");
 if(!tasks.length) return empty(list,"No tasks yet. Add your first task above.");
 for(const task of tasks){
  const {card}=itemCard(task.title,task.item_data?.done?"Completed":"Not completed"); if(task.item_data?.done) card.classList.add("done");
  const check=document.createElement("input"); check.type="checkbox"; check.className="check"; check.checked=!!task.item_data?.done; check.setAttribute("aria-label","Mark task complete");
  check.addEventListener("change",async()=>{const previous=!check.checked;check.disabled=true;try{const {error}=await db.from("user_workspace_items").update({item_data:{...task.item_data,done:check.checked},updated_at:new Date().toISOString()}).eq("id",task.id).eq("user_id",user.id);if(error)throw error;await loadTasks();}catch(error){check.checked=previous;showError("Could not update task.",error);}finally{check.disabled=false;}});
  const actions=document.createElement("div"); actions.className="item-actions";
  actions.append(safeButton("Delete","danger",async()=>{if(!confirm("Delete this task?"))return;try{const {error}=await db.from("user_workspace_items").delete().eq("id",task.id).eq("user_id",user.id);if(error)throw error;say("Task deleted.");await loadTasks();}catch(error){showError("Could not delete task.",error);}}));
  card.prepend(check);card.append(actions);list.append(card);
 }
}
async function loadNotes(){
 const {data,error}=await db.from("user_workspace_items").select("id,title,description,item_data,updated_at").eq("user_id",user.id).eq("module_code","general").eq("item_type","note").order("updated_at",{ascending:false}).limit(100);
 if(error)throw error;const list=$("noteList");list.replaceChildren();if(!data?.length)return empty(list,"No notes yet. Save your first note above.");
 for(const note of data){const {card}=itemCard(note.title,note.item_data?.body||note.description||"");const actions=document.createElement("div");actions.className="item-actions";
  actions.append(safeButton("Edit","",()=>openNoteEditor(note)));
  actions.append(safeButton("Delete","danger",async()=>{if(!confirm("Delete this note?"))return;try{const {error}=await db.from("user_workspace_items").delete().eq("id",note.id).eq("user_id",user.id);if(error)throw error;say("Note deleted.");await loadNotes();}catch(error){showError("Could not delete note.",error);}}));
  card.append(actions);list.append(card);
 }
}
function openNoteEditor(note){editingNoteId=note.id;$("editNoteTitle").value=note.title;$("editNoteBody").value=note.item_data?.body||note.description||"";$("noteEditor").showModal();$("editNoteTitle").focus();}
$("noteEditor").addEventListener("close",()=>{editingNoteId=null;});
$("closeNoteEditor").addEventListener("click",()=>$("noteEditor").close());
$("cancelNoteEdit").addEventListener("click",()=>$("noteEditor").close());
$("noteEditorForm").addEventListener("submit",async event=>{
 event.preventDefault();if(!editingNoteId||submitting)return;const title=$("editNoteTitle").value.trim(),body=$("editNoteBody").value.trim();if(!title||!body)return say("Title and note text are required.");
 submitting=true;const button=event.submitter;button.disabled=true;
 try{const {error}=await db.from("user_workspace_items").update({title,description:body,item_data:{kind:"note",body},updated_at:new Date().toISOString()}).eq("id",editingNoteId).eq("user_id",user.id);if(error)throw error;$("noteEditor").close();say("Note updated.");await loadNotes();}
 catch(error){showError("Could not update note.",error);}finally{submitting=false;button.disabled=false;}
});
async function submitItem(event,kind){
 event.preventDefault();if(submitting)return;
 const isTask=kind==="task",title=$(isTask?"taskTitle":"noteTitle").value.trim(),body=isTask?"":$("noteBody").value.trim();if(!title||(kind==="note"&&!body))return;
 submitting=true;const button=event.submitter;button.disabled=true;
 try{const {error}=await db.from("user_workspace_items").insert({user_id:user.id,item_type:isTask?"project":"note",module_code:"general",title,description:body,item_data:isTask?{kind:"task",done:false}:{kind:"note",body}});if(error)throw error;
  $(isTask?"taskTitle":"noteTitle").value="";if(!isTask)$("noteBody").value="";say(isTask?"Task saved to your account.":"Note saved to your account.");await (isTask?loadTasks():loadNotes());
 }catch(error){showError(isTask?"Could not save task. Please try again.":"Could not save note. Please try again.",error);}finally{submitting=false;button.disabled=false;}
}
$("taskForm").addEventListener("submit",e=>submitItem(e,"task"));
$("noteForm").addEventListener("submit",e=>submitItem(e,"note"));
async function start(){
 if(!cfg.url||!cfg.publishableKey){setStatus("Account connection is not configured.");return;}
 db=createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 const {data:{user:current},error}=await db.auth.getUser();if(error||!current){location.href="../account/auth.html?next=workspace";return;}user=current;
 try{await Promise.all([loadTasks(),loadNotes()]);setStatus("Connected · Your tasks and notes sync with Supabase.");}
 catch(error){console.error("Workspace load failed",error);setStatus("Could not load your workspace. Check your connection and try again.");say("Workspace loading failed.");}
}
start().catch(error=>{console.error("Workspace startup failed",error);setStatus("Workspace could not start. Refresh the page to try again.");});