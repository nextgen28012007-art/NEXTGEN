(()=> {
  const button=document.getElementById("accountMenuButton");
  const menu=document.getElementById("accountMenu");
  if(button&&menu){
    button.addEventListener("click",()=>{
      const open=menu.hidden;
      menu.hidden=!open;
      button.setAttribute("aria-expanded",String(open));
    });
    document.addEventListener("click",event=>{
      if(!button.contains(event.target)&&!menu.contains(event.target)){
        menu.hidden=true;
        button.setAttribute("aria-expanded","false");
      }
    });
    document.addEventListener("keydown",event=>{
      if(event.key==="Escape"&&!menu.hidden){
        menu.hidden=true;
        button.setAttribute("aria-expanded","false");
        button.focus();
      }
    });
  }
  const switchButton=document.getElementById("switchAccountButton");
  if(switchButton)switchButton.addEventListener("click",()=>{
    const out=document.getElementById("switchAccountNotice");
    if(out)out.textContent="Switch Account UI is reserved, but session switching is not enabled until the supported multi-account authentication flow is implemented.";
  });
})();