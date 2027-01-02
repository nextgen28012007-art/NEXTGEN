/* NEXTGEN approved mobile navigation: Home, Friends, Messages, Notifications, Profile. */
(() => {
  "use strict";
  if (document.querySelector(".ng-mobile-nav")) return;

  const path = location.pathname.replace(/\/+$/, "") || "/";
  const icons = {
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg>',
    friends: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    messages: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.5 8.5 0 1 1 21 11.5Z"/></svg>',
    notifications: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>',
    profile: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>'
  };
  const items = [
    { label: "Home", href: "/", icon: "home", match: path === "/" },
    { label: "Friends", href: "/friends/", icon: "friends", match: path.startsWith("/friends") },
    { label: "Messages", href: "/messaging/", icon: "messages", match: path.startsWith("/messaging") },
    { label: "Notifications", href: "/account/notifications.html", icon: "notifications", match: path.startsWith("/account/notifications") },
    { label: "Profile", href: "/profile/", icon: "profile", match: path.startsWith("/profile") }
  ];

  const topbar = document.querySelector(".ng-topbar");
  if (topbar && !topbar.querySelector(".ng-mobile-top-actions")) {
    const actions = document.createElement("div");
    actions.className = "ng-mobile-top-actions";
    actions.setAttribute("aria-label", "Search and menu");
    for (const item of [
      { label: "Search", href: "/search/", icon: "search" },
      { label: "Menu", href: "/more/", icon: "menu" }
    ]) {
      const link = document.createElement("a");
      link.className = "ng-mobile-top-action";
      link.href = item.href;
      link.setAttribute("aria-label", item.label);
      link.innerHTML = icons[item.icon];
      actions.append(link);
    }
    topbar.append(actions);
  }

  const nav = document.createElement("nav");
  nav.className = "ng-mobile-nav";
  nav.setAttribute("aria-label", "Primary navigation");
  for (const item of items) {
    const link = document.createElement("a");
    link.className = "ng-mobile-nav-item" + (item.match ? " is-active" : "");
    link.href = item.href;
    link.setAttribute("aria-label", item.label);
    if (item.match) {
      link.setAttribute("aria-current", "page");
    }
    link.innerHTML = icons[item.icon];
    nav.append(link);
  }
  document.body.classList.add("ng-has-top-mobile-nav");
  document.body.append(nav);
})();