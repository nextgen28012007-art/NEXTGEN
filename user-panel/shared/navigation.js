import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.0/+esm";
const config = window.NEXTGEN_USER_PANEL_CONFIG || {};
const root = new URL("../", import.meta.url);
const route = path => new URL(path, root).pathname;
const path = location.pathname.replace(/\/$/, "");
const items = [
  { label: "Home", href: "index.html", active: () => path === route("").replace(/\/$/, "") || path === route("index.html").replace(/\/$/, "") || path.endsWith("/post.html") },
  { label: "Profile", href: "profile/", active: () => path.includes("/profile/") },
  { label: "Friends", href: "friends/", active: () => path.includes("/friends/") },
  { label: "Features", href: "features/", active: () => ["education","business","design","community"].some(x => path.includes("/"+x+"/")) || path.includes("/features/") },
  { label: "More", href: "more/", active: () => ["more","settings","security","privacy","activity","subscription","help"].some(x => path.includes("/"+x+"/")) }
];
const el = (tag, attrs = {}, value = "") => {
  const n = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (key === "class") n.className = val;
    else n.setAttribute(key, val);
  }
  if (value) n.textContent = value;
  return n;
};
function buildNavigation() {
  document.querySelector("header.topbar")?.remove();
  document.querySelector("nav.primary-nav")?.remove();
  const header = el("header", { class: "topbar ng-global-header" });
  header.append(el("a", { class: "brand", href: route("index.html"), "aria-label": "NEXTGEN Home" }, "NEXTGEN"));
  const search = el("form", { class: "search", id: "global-search", role: "search" });
  search.append(el("input", { name: "q", type: "search", placeholder: "Search people and public posts", "aria-label": "Search NEXTGEN", autocomplete: "off" }));
  search.append(el("button", { type: "submit", "aria-label": "Search NEXTGEN" }, "⌕"));
  const actions = el("div", { class: "header-actions" });
  actions.append(el("a", { href: route("messaging/") }, "Messages"));
  const noticeLink = el("a", { href: route("notifications/"), class: "ng-notifications-link" }, "Notifications");
  actions.append(noticeLink);
  const account = el("button", { id: "account-toggle", class: "account-toggle", type: "button", "aria-expanded": "false", "aria-controls": "account-menu" }, "Account ▾");
  actions.append(account);
  const menu = el("div", { id: "account-menu", class: "account-menu", hidden: "" });
  menu.append(el("a", { href: route("profile/") }, "My profile"));
  menu.append(el("a", { href: route("settings/") }, "Settings"));
  menu.append(el("a", { href: route("more/") }, "More"));
  const signout = el("button", { id: "sign-out", type: "button" }, "Sign out");
  menu.append(signout);
  header.append(search, actions, menu);
  const nav = el("nav", { class: "primary-nav ng-primary-nav", "aria-label": "Main navigation" });
  for (const item of items) nav.append(el("a", { href: route(item.href), ...(item.active() ? { class: "active", "aria-current": "page" } : {}) }, item.label));
  document.body.prepend(nav);
  document.body.prepend(header);
  account.addEventListener("click", event => {
    event.stopImmediatePropagation();
    menu.hidden = !menu.hidden;
    account.setAttribute("aria-expanded", String(!menu.hidden));
  }, true);
  document.addEventListener("click", event => {
    if (!header.contains(event.target)) {
      menu.hidden = true;
      account.setAttribute("aria-expanded", "false");
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !menu.hidden) {
      menu.hidden = true;
      account.setAttribute("aria-expanded", "false");
      account.focus();
    }
  });
  search.addEventListener("submit", event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    const q = new FormData(search).get("q")?.toString().trim();
    if (q) location.assign(route("search/") + "?q=" + encodeURIComponent(q));
  }, true);
  signout.addEventListener("click", async event => {
    event.stopImmediatePropagation();
    signout.disabled = true;
    try {
      if (!config.supabaseUrl || !config.supabasePublishableKey) throw new Error("Account service is not configured.");
      const db = createClient(config.supabaseUrl, config.supabasePublishableKey);
      const { error } = await db.auth.signOut();
      if (error) throw error;
      location.assign(route("auth.html"));
    } catch (error) {
      console.error("Sign out failed", error);
      signout.disabled = false;
      signout.textContent = "Sign out failed — retry";
    }
  });
  updateUnreadCount(noticeLink);
}
async function updateUnreadCount(link) {
  if (!config.supabaseUrl || !config.supabasePublishableKey) return;
  try {
    const db = createClient(config.supabaseUrl, config.supabasePublishableKey);
    const { data: { session }, error: sessionError } = await db.auth.getSession();
    if (sessionError || !session) return;
    const { count, error } = await db.from("user_notifications").select("id", { count: "exact", head: true }).is("read_at", null);
    if (error) throw error;
    if (count > 0) link.append(el("span", { class: "count ng-unread-count", "aria-label": count + " unread notifications" }, String(count > 99 ? "99+" : count)));
  } catch (error) {
    console.warn("Unread notification count is unavailable", error);
  }
}
buildNavigation();
