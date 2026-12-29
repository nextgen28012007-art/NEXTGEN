import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg=window.NEXTGEN_SUPABASE_CONFIG||{};
const sb=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey):null;
const page=document.body.dataset.page;
const account=document.getElementById("eduPageAccount");
const status=document.getElementById("eduPageStatus");
const nav=document.querySelector('.edu-page-nav a[data-page="'+page+'"]');
if(nav)nav.setAttribute("aria-current","page");
if(sb){sb.auth.getUser().then(({data})=>{account.textContent=data.user?"Signed in to NEXTGEN":"Guest view · sign in for personal records"}).catch(()=>{account.textContent="Account status unavailable"});}
else account.textContent="Account configuration unavailable";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const mount=document.getElementById("eduPageData");
if(page==="courses"&&sb&&mount){
 sb.from("edu_courses").select("id,title,subject,description,education_level,course_code").eq("status","published").order("created_at",{ascending:false}).then(({data,error})=>{
  if(error){mount.innerHTML='<div class="edu-page-empty">Published courses are not available right now.</div>';return}
  if(!data?.length){mount.innerHTML='<div class="edu-page-empty">No published courses yet.</div>';return}
  mount.innerHTML=data.map(c=>'<article class="edu-course-card"><small>'+esc(c.education_level||"Course")+'</small><h3>'+esc(c.title)+'</h3><p>'+esc(c.description||"Course information will be added.")+'</p><p>'+esc(c.subject||"")+'</p><a href="../course-details/?id='+encodeURIComponent(c.id)+'">Open course details →</a></article>').join("");
 });
}
if(page==="classes"&&sb&&mount){
 sb.from("edu_youtube_videos").select("video_id,title,subject,chapter,published_at").eq("is_verified",true).eq("privacy_status","public").order("published_at",{ascending:false}).then(({data,error})=>{
  if(error){mount.innerHTML='<div class="edu-page-empty">Official class catalog is unavailable.</div>';return}
  if(!data?.length){mount.innerHTML='<div class="edu-page-empty">No verified official classes are published yet.</div>';return}
  mount.innerHTML=data.map(v=>'<article class="edu-video-card"><iframe loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen title="'+esc(v.title)+'" src="https://www.youtube-nocookie.com/embed/'+encodeURIComponent(v.video_id)+'"></iframe><h3>'+esc(v.title)+'</h3><p>'+esc([v.subject,v.chapter].filter(Boolean).join(" · "))+'</p><a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v='+encodeURIComponent(v.video_id)+'">Watch on official YouTube channel ↗</a></article>').join("");
 });
}
if(page==="ai"&&sb&&mount){
 const button=document.getElementById("eduAiVideoSearch"),input=document.getElementById("eduAiVideoQuery");
 button?.addEventListener("click",async()=>{
  const query=input.value.trim();if(query.length<2){mount.innerHTML='<div class="edu-page-empty">Enter at least two characters.</div>';return}
  button.disabled=true;button.textContent="Searching…";
  try{const {data,error}=await sb.functions.invoke("education-ai-videos",{body:{query}});if(error)throw error;
   mount.innerHTML=(data.videos||[]).map(v=>'<article class="edu-video-card"><h3>'+esc(v.title)+'</h3><p>'+esc([v.subject,v.chapter].filter(Boolean).join(" · "))+'</p><a href="'+esc(v.url)+'" target="_blank" rel="noopener noreferrer">Watch official class ↗</a></article>').join("")||'<div class="edu-page-empty">No matching video from the official channel.</div>';
  }catch{mount.innerHTML='<div class="edu-page-empty">Official video search is not available right now.</div>'}
  finally{button.disabled=false;button.textContent="Find official class videos"}
 });
}