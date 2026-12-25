(() => {
  const toast = document.getElementById("toast");
  let toastTimer;
  function notify(message) { if(!toast)return;toast.textContent=message;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),2600); }
  const actionMessages={tools:"Open the NEXTGEN Tools workspace.",resources:"The learning and resource library is part of the NEXTGEN roadmap.",account:"Account preview is available from the dashboard module links.",vision:"AI Vision will be available after an AI provider is securely configured.",research:"Research tools are planned for the NEXTGEN AI workspace.",tasks:"Tasks and productivity tools are planned for a future update.",notes:"Your notes workspace will be added in a later phase.",files:"Cloud file storage is not connected in this frontend preview.",upgrade:"Payment and plan screens are frontend previews only until backend integration."};
  document.querySelectorAll("[data-action]").forEach(button=>button.addEventListener("click",()=>{const action=button.dataset.action;if(action==="chat")location.href="ai/chat.html";else if(action==="tools")location.href="tools/";else if(action==="account")location.href="account/";else notify(actionMessages[action]||"This feature is a frontend preview.");}));
  document.getElementById("menuToggle")?.addEventListener("click",()=>document.getElementById("sidebar")?.classList.toggle("open"));
  document.querySelectorAll(".nav-link").forEach(link=>link.addEventListener("click",()=>{document.querySelectorAll(".nav-link").forEach(item=>item.classList.remove("active"));link.classList.add("active");document.getElementById("sidebar")?.classList.remove("open");if(link.getAttribute("href")?.startsWith("#")&&!["#dashboard","#ai"].includes(link.getAttribute("href")))notify(link.textContent.trim()+" is not a separate page yet.");}));
  document.getElementById("notificationButton")?.addEventListener("click",()=>notify("You're all caught up — no new notifications."));
  document.getElementById("themeButton")?.addEventListener("click",()=>document.body.classList.toggle("light-mode"));
  document.getElementById("languageButton")?.addEventListener("click",()=>notify("বাংলা ভাষার ইন্টারফেস পরবর্তী ধাপে যুক্ত করা হবে।"));
  const search=document.getElementById("globalSearch");
  if(search){
    const go=()=>{const q=search.value.trim();if(q)location.href="search/?q="+encodeURIComponent(q);};
    search.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();go();}});
    search.addEventListener("search",()=>{if(!search.value.trim())return;go();});
    search.addEventListener("input",()=>{if(!search.value.trim())document.querySelectorAll(".module-card").forEach(c=>c.hidden=false);});
  }
  document.addEventListener("keydown",event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="k"){event.preventDefault();search?.focus();}});
})();