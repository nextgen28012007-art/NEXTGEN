import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg=window.NEXTGEN_SUPABASE_CONFIG||{};
const sb=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey):null;
const $=id=>document.getElementById(id);
const levels=["All","School","College","Polytechnic","University","Skills","Online Courses"];
let user=null,level="All",courses=[],classes=[],memberships=[];
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400)}
function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el}
function empty(parent,message){parent.replaceChildren(node("div","empty",message))}
function roleLabel(role){return ({student:"Student workspace",teacher:"Teacher workspace",institution_admin:"Institution admin workspace",owner:"NEXTGEN Owner workspace"})[role]||"Education workspace"}
function renderWorkspaces(){
 const root=$("workspaceGrid");root.replaceChildren();
 const roles=new Set(memberships.map(x=>x.role));
 if(user)roles.add("student");
 if(user&&roles.has("owner"))roles.add("institution_admin");
 const items=[["student","Student workspace","Courses, assignments, exams, results, progress and your temporary Education AI sessions.","#student-tools","◉"],["teacher","Teacher workspace","Manage courses, chapters, lessons, assignments, questions, exams and released results.","#catalog","✎"],["institution_admin","Institution workspace","Manage institution profile, memberships, academic structure and teacher access.","#workspace","▦"],["owner","NEXTGEN Owner workspace","Platform-level oversight and education configuration.","#workspace","◆"]];
 const visible=items.filter(x=>roles.has(x[0]));
 if(!visible.length){empty(root,"Sign in to access Education. Your Student workspace will use your existing NEXTGEN account.");return}
 visible.forEach(([role,title,desc,href,icon])=>{const card=node("article","workspace-card");card.append(node("span","role-icon",icon),node("h3","",title),node("p","",desc));const link=node("a","", "Open workspace →");link.href=href;card.append(link);root.append(card)});
 $("roleCount").textContent=visible.length;
}
function renderCourses(){
 const root=$("courseGrid"),q=$("courseSearch").value.trim().toLowerCase();root.replaceChildren();
 const found=courses.filter(c=>(level==="All"||c.education_level===level)&&[c.title,c.subject,c.description,c.education_level].join(" ").toLowerCase().includes(q));
 if(!found.length){empty(root,"No published courses found for this filter.");return}
 found.forEach(c=>{const card=node("article","course-card");card.append(node("span","tag",c.education_level||"Course"),node("div","subject",(c.subject||"GENERAL").toUpperCase()),node("h3","",c.title),node("p","",c.description||"Course details will be available soon."));const meta=node("p","",[(c.course_code||""),c.delivery_mode||"Self-paced"].filter(Boolean).join(" · "));card.append(meta);const btn=node("button","", "View course");btn.type="button";btn.addEventListener("click",()=>toast("Course detail and enrollment workflow is being connected to the Education database."));card.append(btn);root.append(card)});
}
function renderClasses(){
 const root=$("classGrid");root.replaceChildren();
 if(!classes.length){empty(root,"No video classes have been published yet.");return}
 classes.forEach(item=>{const card=node("article","class-card");const frame=node("iframe");frame.src="https://www.youtube-nocookie.com/embed/"+encodeURIComponent(item.video_id);frame.title=item.title;frame.loading="lazy";frame.referrerPolicy="strict-origin-when-cross-origin";frame.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";frame.allowFullscreen=true;card.append(frame,node("h3","",item.title),node("p","",[item.subject,item.semester].filter(Boolean).join(" · ")));const a=node("a","", "Watch on YouTube ↗");a.href=item.youtube_url;a.target="_blank";a.rel="noopener noreferrer";card.append(a);root.append(card)});
}
async function load(){
 if(!sb){$("accountState").textContent="Configuration unavailable";empty($("workspaceGrid"),"NEXTGEN database configuration is unavailable.");empty($("courseGrid"),"Courses cannot be loaded right now.");empty($("classGrid"),"Classes cannot be loaded right now.");return}
 const [auth,coursesResult,classesResult]=await Promise.all([sb.auth.getUser(),sb.from("edu_courses").select("id,title,subject,description,education_level,course_code,delivery_mode").eq("status","published").order("created_at",{ascending:false}),sb.from("education_classes").select("id,title,subject,semester,description,youtube_url,video_id,sort_order").eq("is_published",true).order("sort_order",{ascending:true}).order("created_at",{ascending:false})]);
 user=auth.data?.user||null;$("accountState").textContent=user?"Signed in":"Guest view";
 if(coursesResult.error){courses=[];empty($("courseGrid"),"Published courses are not available yet.")}
 else courses=coursesResult.data||[];
 if(classesResult.error){classes=[];empty($("classGrid"),"Video classes could not be loaded right now.")}
 else classes=classesResult.data||[];
 if(user){
  const ownerCheck=await sb.rpc("edu_is_active_owner");
  if(!ownerCheck.error&&ownerCheck.data===true)memberships.push({role:"owner"});
  const result=await sb.from("edu_institution_members").select("institution_id,role,status").eq("user_id",user.id).eq("status","active");
  if(!result.error)memberships=result.data||[];
  const enroll=await sb.from("edu_enrollments").select("id",{count:"exact",head:true}).eq("student_id",user.id);
  $("enrollmentCount").textContent=enroll.error?"—":String(enroll.count??0);
 }else $("enrollmentCount").textContent="—";
 $("courseCount").textContent=courses.length;$("classCount").textContent=classes.length;
 renderWorkspaces();renderCourses();renderClasses();
}
$("courseSearch").addEventListener("input",renderCourses);
$("levelFilters").addEventListener("click",event=>{const btn=event.target.closest("button[data-level]");if(!btn)return;level=btn.dataset.level;document.querySelectorAll("#levelFilters button").forEach(el=>el.classList.toggle("active",el===btn));renderCourses()});
load().catch(error=>{console.error("Education initialization failed",error);toast("Education could not load. Please try again.")});
