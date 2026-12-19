(() => {
  const input=document.getElementById("promptInput");
  const send=document.getElementById("sendButton");
  const messages=document.getElementById("messages");
  const welcome=document.getElementById("welcome");
  const toast=document.getElementById("toast");
  const fileInput=document.getElementById("fileInput");
  const fileName=document.getElementById("fileName");
  const charCount=document.getElementById("charCount");
  let toastTimer;
  function notify(text){toast.textContent=text;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),2400)}
  function addMessage(text,kind,label){const item=document.createElement("div");item.className="message "+kind;if(label){const tag=document.createElement("span");tag.className="message-label";tag.textContent=label;item.appendChild(tag)}item.appendChild(document.createTextNode(text));messages.appendChild(item);messages.classList.add("has-messages");messages.scrollTop=messages.scrollHeight}
  function submit(){const text=input.value.trim();if(!text)return;welcome.style.display="none";addMessage(text,"user","YOU");addMessage("This is a frontend preview. NEXTGEN AI is not connected to an AI provider yet, so no AI response has been generated. Your message has only been displayed in this browser session.","notice","SYSTEM");input.value="";charCount.textContent="0 / 8000";send.disabled=true;setTimeout(()=>{send.disabled=false;input.focus()},250)}
  send.addEventListener("click",submit);
  input.addEventListener("input",()=>{charCount.textContent=input.value.length+" / 8000";send.disabled=!input.value.trim()});
  input.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();submit()}});
  document.querySelectorAll("[data-prompt]").forEach(button=>button.addEventListener("click",()=>{input.value=button.dataset.prompt;charCount.textContent=input.value.length+" / 8000";input.focus()}));
  document.getElementById("newChat").addEventListener("click",()=>{messages.replaceChildren();messages.classList.remove("has-messages");welcome.style.display="";input.value="";charCount.textContent="0 / 8000";fileName.textContent="";notify("New preview chat started.")});
  document.getElementById("clearChat").addEventListener("click",()=>{messages.replaceChildren();messages.classList.remove("has-messages");welcome.style.display="";notify("Current preview messages cleared.")});
  document.getElementById("attachButton").addEventListener("click",()=>fileInput.click());
  fileInput.addEventListener("change",()=>{const file=fileInput.files&&fileInput.files[0];if(file){fileName.textContent=file.name;notify("File selected locally. Upload and analysis are not connected yet.")}});
  document.getElementById("menuToggle").addEventListener("click",()=>document.getElementById("chatSidebar").classList.toggle("open"));
  document.querySelectorAll("[data-preview]").forEach(link=>link.addEventListener("click",e=>{e.preventDefault();notify(link.dataset.preview+" is planned for a later phase.")}));
})();