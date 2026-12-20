const search=document.querySelector("#faq-search");
const items=[...document.querySelectorAll(".faq-item")];
const filters=[...document.querySelectorAll("[data-filter]")];
const empty=document.querySelector("#faq-empty");
const count=document.querySelector("#faq-count");
let category="all";
function applyFilter(){
  const term=(search?.value||"").trim().toLocaleLowerCase();
  let visible=0;
  for(const item of items){
    const matchesCategory=category==="all"||item.dataset.category===category;
    const haystack=(item.dataset.search+" "+item.textContent).toLocaleLowerCase();
    const matchesTerm=!term||haystack.includes(term);
    const show=matchesCategory&&matchesTerm;
    item.hidden=!show;
    if(show)visible++;
  }
  empty.hidden=visible!==0;
  count.textContent=visible===items.length?"Showing all help articles.":`Showing ${visible} of ${items.length} help articles.`;
}
search?.addEventListener("input",applyFilter);
for(const button of filters){
  button.addEventListener("click",()=>{
    category=button.dataset.filter||"all";
    for(const filter of filters)filter.setAttribute("aria-pressed",String(filter===button));
    applyFilter();
  });
}
applyFilter();