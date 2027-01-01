/* NEXTGEN's compact five-action mobile navigation. */
(() => {
  "use strict";
  if (document.querySelector(".ng-mobile-nav")) return;
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const items = [
    { label: "Home", href: "/", icon: "⌂", match: path === "/" },
    { label: "Friends", href: "/friends/", icon: "♧", match: path.startsWith("/friends") },
    { label: "Create", action: true, icon: "+", match: false },
    { label: "Messages", href: "/messaging/", icon: "✉", match: path.startsWith("/messaging") },
    { label: "More", href: "/more/", icon: "⋯", match: path.startsWith("/more") || path.startsWith("/account") }
  ];
  const nav = document.createElement("nav");
  nav.className = "ng-mobile-nav";
  nav.setAttribute("aria-label", "Primary navigation");
  for (const item of items) {
    const control = document.createElement(item.action ? "button" : "a");
    control.className = "ng-mobile-nav-item" + (item.match ? " is-active" : "") + (item.action ? " is-create" : "");
    control.setAttribute("aria-label", item.label);
    if (item.action) {
      control.type = "button";
      control.addEventListener("click", () => {
        if (path === "/") {
          const composer = document.getElementById("postText");
          composer?.scrollIntoView({ behavior: "smooth", block: "center" });
          composer?.focus({ preventScroll: true });
        } else {
          location.assign("/#postComposer");
        }
      });
    } else {
      control.href = item.href;
      if (item.match) control.setAttribute("aria-current", "page");
    }
    const icon = document.createElement("span");
    icon.className = "ng-mobile-nav-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = item.icon;
    const label = document.createElement("span");
    label.className = "ng-mobile-nav-label";
    label.textContent = item.label;
    control.append(icon, label);
    nav.append(control);
  }
  document.body.classList.add("ng-has-top-mobile-nav");
  document.body.append(nav);
})();