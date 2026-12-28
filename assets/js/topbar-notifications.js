import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg=window.NEXTGEN_SUPABASE_CONFIG||{};
const sb=cfg.url&&cfg.publishableKey?createClient(cfg.url,cfg.publishableKey):null;
const links=[...document.querySelectorAll("[data-notification-link]")];
let channel=null,uid=null,timer=null;
function render(count){
  links.forEach(link=>{
    const badge=link.querySelector("[data-notification-count]");
    if(!badge)return;
    const value=Math.max(0,Number(count)||0);
    badge.textContent=value>99?"99+":String(value);
    badge.hidden=value===0;
    link.setAttribute("aria-label",value?"Notifications, "+value+" unread":"Notifications");
  });
}
async function refresh(){
  if(!sb||!uid){render(0);return;}
  const {count,error}=await sb.from("user_notifications").select("id",{count:"exact",head:true}).eq("user_id",uid).is("read_at",null);
  if(error){console.error("Notification count failed",error);return;}
  render(count||0);
}
async function init(){
  if(!sb||!links.length)return;
  const {data}=await sb.auth.getUser();
  uid=data?.user?.id||null;
  await refresh();
  if(uid){
    channel=sb.channel("topbar-notifications-"+uid)
      .on("postgres_changes",{event:"*",schema:"public",table:"user_notifications",filter:"user_id=eq."+uid},()=>{
        window.clearTimeout(timer);timer=window.setTimeout(refresh,180);
      }).subscribe();
  }
  sb.auth.onAuthStateChange((_event,session)=>{
    uid=session?.user?.id||null;
    if(channel){sb.removeChannel(channel);channel=null;}
    if(uid){
      channel=sb.channel("topbar-notifications-"+uid)
        .on("postgres_changes",{event:"*",schema:"public",table:"user_notifications",filter:"user_id=eq."+uid},refresh)
        .subscribe();
    }
    refresh();
  });
}
init().catch(error=>console.error("Notification navigation failed",error));