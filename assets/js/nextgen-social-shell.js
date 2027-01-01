(()=>{"use strict";
const path=location.pathname;
const base=path.includes("/community/")||path.includes("/friends/")||path.includes("/messaging/")||path.includes("/profile/")? "../":"";
const links=[
 {label:"Home",icon:"⌂",href:base+"index.html",match:p=>p==="/"||p==="/index.html"||p.endsWith("/index.html")&&!/\/(community|friends|messaging|profile)\//.test(p)},
 {label:"Friends",icon:"♧",href:base+"friends/",match:p=>p.includes("/friends/")},
 {label:"Community",icon:"◎",href:base+"community/",match:p=>p.includes("/community/")},
 {label:"Messages",icon:"✉",href:base+"messaging/",match:p=>p.includes("/messaging/")},
 {label:"Profile",icon:"◉",href:base+"profile/",match:p=>p.includes("/profile/")}
];
if(!document.querySelector(".ng-mobile-nav")){
 const nav=document.createElement("nav");nav.className="ng-mobile-nav";nav.setAttribute("aria-label","Main app navigation");
 for(const item of links){const a=document.createElement("a");a.href=item.href;a.innerHTML="<span aria-hidden='true'></span><small></small>";a.querySelector("span").textContent=item.icon;a.querySelector("small").textContent=item.label;if(item.match(path)){a.setAttribute("aria-current","page")}nav.append(a)}
 document.body.append(nav);
}
document.body.classList.add("ng-social-app");
})();