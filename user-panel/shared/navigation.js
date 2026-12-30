import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.0/+esm";
const config=window.NEXTGEN_USER_PANEL_CONFIG||{},root=new URL("../",import.meta.url),route=p=>new URL(p,root).pathname,path=location.pathname.replace(/\/$/,"");
const items=[{label:"Home",href:"index.html",active:()=>path===route("").replace(/\/$/,"")||path===route("index.html").replace(/\/$/,"")||path.endsWith("/post.html")},{label:"Profile",href:"profile/",active:()=>path.includes("/profile/")},{label:"Friends",href:"friends/",active:()=>path.includes("/friends/")},{label:"Features",href:"features/",active:()=>["education","business","design","community"].some(x=>path.includes("/"+x+"/"))||path.includes("/features/")},{label:"More",href:"more/",active:()=>["more","settings","security","privacy","activity","subscription","help"].some(x=>path.includes("/"+x+"/"))}];
const el=(tag,attrs={},value="")=>{const n=document.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k==="class")n.className=v;else n.setAttribute(k,v)}if(value)n.textContent=value;return n};
function build(){document.querySelector("header.topbar")?.remove();document.querySelector("nav.primary-nav")?.remove();const h=el("header",{class:"topbar ng-global-header"});h.append(el("a",{class:"brand",href:route("index.html"),"aria-label":"NEXTGEN Home"},"NEXTGEN"));const s=el("form",{class:"search",id:"global-search",role:"search"});s.append(el("input",{name:"q",type:"search",placeholder:"Search people, posts or features","aria-label":"Search NEXTGEN",autocomplete:"off"}),el("button",{type:"submit","aria-label":"Search NEXTGEN"},"⌕"));const actions=el("div",{class:"header-actions"});actions.append(el("a",{href:route("messaging/")},"Messages"));const notice=el("a",{href:route("notifications/"),class:"ng-notifications-link"},"Notifications");actions.append(notice);const account=el("button",{id:"account-toggle",class:"account-toggle",type:"button","aria-expanded":"false","aria-controls":"account-menu"},"Account ▾");actions.append(account);const menu=el("div",{id:"account-menu",class:"account-menu",hidden:""});menu.append(el("a",{href:route("profile/")},"My profile"),el("a",{href:route("settings/")},"Settings"),el("a",{href:route("more/")},"More"));const out=el("button",{id:"sign-out",type:"button"},"Sign out");menu.append(out);h.append(s,actions,menu);const nav=el("nav",{class:"primary-nav ng-primary-nav","aria-label":"Main navigation"});for(const i of items)nav.append(el("a",{href:route(i.href),...(i.active()?{class:"active","aria-current":"page"}:{})},i.label));document.body.prepend(nav);document.body.prepend(h);account.addEventListener("click",e=>{e.stopImmediatePropagation();menu.hidden=!menu.hidden;account.setAttribute("aria-expanded",String(!menu.hidden))},true);document.addEventListener("click",e=>{if(!h.contains(e.target)){menu.hidden=true;account.setAttribute("aria-expanded","false")}});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!menu.hidden){menu.hidden=true;account.setAttribute("aria-expanded","false");account.focus()}});s.addEventListener("submit",e=>{e.preventDefault();e.stopImmediatePropagation();const q=new FormData(s).get("q")?.toString().trim();if(q)location.assign(route("search/")+"?q="+encodeURIComponent(q))},true);out.addEventListener("click",async e=>{e.stopImmediatePropagation();out.disabled=true;try{if(!config.supabaseUrl||!config.supabasePublishableKey)throw Error("Account service is not configured.");const db=createClient(config.supabaseUrl,config.supabasePublishableKey),{error}=await db.auth.signOut();if(error)throw error;location.assign(route("auth.html"))}catch(err){console.error(err);out.disabled=false;out.textContent="Sign out failed — retry"}});initUnread(notice)}
async function initUnread(link){if(!config.supabaseUrl||!config.supabasePublishableKey)return;try{const db=createClient(config.supabaseUrl,config.supabasePublishableKey),{data:{session},error}=await db.auth.getSession();if(error||!session)return;const refresh=async()=>{const{count,error}=await db.from("user_notifications").select("id",{count:"exact",head:true}).is("read_at",null);if(error)throw error;link.querySelector(".ng-unread-count")?.remove();if(count>0)link.append(el("span",{class:"count ng-unread-count","aria-label":count+" unread notifications"},String(count>99?"99+":count)))};await refresh();db.channel("header-unread-count").on("postgres_changes",{event:"*",schema:"public",table:"user_notifications",filter:"user_id=eq."+session.user.id},refresh).subscribe()}catch(e){console.warn("Unread notification count unavailable",e)}}
document.documentElement.dataset.ngSecurity="checking";
async function enforceAssurance(){
 if(!config.supabaseUrl||!config.supabasePublishableKey){document.documentElement.dataset.ngSecurity="blocked";return false;}
 try{
  const db=createClient(config.supabaseUrl,config.supabasePublishableKey),{data:{session},error}=await db.auth.getSession();
  if(error)throw error;
  if(!session){location.replace(route("auth.html"));return false;}
  const{data:userData,error:userError}=await db.auth.getUser();if(userError||!userData.user)throw userError||new Error("Session could not be verified by Auth.");
  const{data,error:assuranceError}=await db.auth.getAuthenticatorAssuranceLevel();if(assuranceError)throw assuranceError;
  if(data.nextLevel==="aal2"&&data.currentLevel!=="aal2"){location.replace(route("auth.html"));return false;}
  try{
   const{data:p,error:pe}=await db.from("user_account_preferences").select("color_mode,high_contrast,reduced_motion,text_scale").eq("user_id",session.user.id).maybeSingle();
   if(pe&&pe.code!=="PGRST205"&&pe.code!=="42P01")throw pe;
   const prefs=p||{};
   document.documentElement.dataset.ngColorMode=prefs.color_mode||"light";
   document.documentElement.dataset.ngHighContrast=String(!!prefs.high_contrast);
   document.documentElement.dataset.ngReducedMotion=String(!!prefs.reduced_motion);
   document.documentElement.dataset.ngTextScale=prefs.text_scale||"normal";
  }catch(prefError){console.warn("Account appearance preferences unavailable",prefError);}
  document.documentElement.dataset.ngSecurity="ready";return true;
 }catch(error){
  console.error("Session assurance check failed",error);
  document.documentElement.dataset.ngSecurity="blocked";
  document.body.innerHTML="<main role=\"alert\"><h1>Security check unavailable</h1><p>We could not verify this session. Refresh the page or sign in again.</p></main>";
  return false;
 }
}
enforceAssurance().then(allowed=>{if(allowed)build()});
