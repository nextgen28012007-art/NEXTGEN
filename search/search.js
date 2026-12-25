(()=>{
const catalog=[
["NEXTGEN AI","AI Chat, assistant, artificial intelligence, chatbot, প্রশ্ন, উত্তর","../ai/chat.html","AI"],
["NEXTGEN Tools","PDF merge split compress convert image text calculator QR code barcode password color picker","../tools/","Tools"],
["Business","online store products inventory stock orders customers invoice sales reports","../business/","Business"],
["Education","class diploma engineering video lessons notes PDF courses MCQ exam quiz results study plan","../education/","Education"],
["Design","logo poster banner thumbnail social media brand kit templates color palette image editor","../design/","Design"],
["Developer","HTML CSS JavaScript editor live preview JSON formatter API tester SQL Python coding","../developer/","Developer"],
["Community","posts discussions comments groups questions answers profiles follow report","../community/","Community"],
["Account & Dashboard","profile personal information privacy settings files projects courses orders notifications","../account/","Account"],
["Subscription Management","free pro business plan pricing billing payment bKash Nagad Rocket transaction ID","../payments/","Payments"],
["Admin Panel","users roles permissions courses AI provider settings payment review audit logs","../admin/","Admin"],
["PDF Tools","merge PDF split PDF compress PDF rotate PDF watermark protect PDF","../tools/","Tools"],
["Image Tools","image compressor converter resize crop background remover WebP","../tools/","Tools"],
["Text Tools","word counter character counter case converter text formatter compare","../tools/","Tools"],
["Calculation Tools","age calculator date calculator percentage calculator scientific calculator unit converter","../tools/","Tools"],
["Diploma Engineering","polytechnic diploma semester engineering video classes notes","../education/","Education"],
["Payment Instructions","bKash Nagad Rocket payment number transaction ID verification","../payments/","Payments"],
["My Profile","account profile personal information settings","../account/","Account"],
["AI Research","research question explainer AI tutor","../ai/chat.html","AI"]
];
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
function normalize(s){return s.toLocaleLowerCase().normalize("NFKC").replace(/[\u200B-\u200D\uFEFF]/g,"").trim()}
function render(){
 const q=normalize($("query").value),root=$("results");root.replaceChildren();
 if(!q){$("summary").textContent="Enter a keyword to search across NEXTGEN modules and available features.";return}
 const terms=q.split(/\s+/).filter(Boolean);
 const scored=catalog.map(item=>{const title=normalize(item[0]),desc=normalize(item[1]),all=title+" "+desc+" "+normalize(item[3]);let score=0;for(const t of terms){if(title===t)score+=12;else if(title.includes(t))score+=8;if(desc.includes(t))score+=4;if(all.includes(t))score+=2;}return{item,score};}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
 $("summary").textContent=scored.length?scored.length+" matching results":"No exact match found. Try a shorter or different keyword.";
 if(!scored.length){const p=document.createElement("p");p.className="empty";p.textContent="No matching item is currently listed in NEXTGEN. This search covers the platform's published modules and feature catalogue; it does not search the open web or private user files.";root.append(p);return}
 for(const {item} of scored){const a=document.createElement("a");a.className="result";a.href=item[2];const small=document.createElement("small");small.textContent=item[3];const strong=document.createElement("strong");strong.textContent=item[0];const p=document.createElement("p");p.textContent=item[1].split(",").slice(0,5).join(" · ");a.append(small,strong,p);root.append(a)}
}
$("searchForm").addEventListener("submit",e=>{e.preventDefault();const q=$("query").value.trim();history.replaceState(null,"","?q="+encodeURIComponent(q));render()});
$("query").value=params.get("q")||"";render();
})();