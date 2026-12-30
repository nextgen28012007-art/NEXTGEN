import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.0/+esm";

const config = window.NEXTGEN_USER_PANEL_CONFIG || {};
const root = new URL("../", import.meta.url);
const route = (path = "") => new URL(path, root).pathname;
const current = location.pathname.replace(/\/$/, "") || route("index.html").replace(/\/$/, "");
const items = [
  ["Home", "index.html", ["", "index.html", "post.html"]],
  ["Profile", "profile/", ["profile", "member.html"]],
  ["Friends", "friends/", ["friends"]],
  ["Features", "features/", ["features", "education", "business", "design", "community"]],
  ["More", "more/", ["more", "settings", "security", "privacy", "activity", "subscription", "help"]]
];
const active = items.find(([, , matches]) => matches.some(match =>
  match === "" ? current === route("index.html").replace(/\/$/, "") :
  current.endsWith("/" + match) || current.endsWith("/" + match + "/index.html") ||
  current.includes("/" + match + "/")
))?.[0] || "";

function element(tag, attrs = {}, text = "") {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else node.setAttribute(key, value);
  }
  if (text) node.textContent = text;
  return node;
}

function buildShell() {
  document.querySelector("header.topbar")?.remove();
  document.querySelector("nav.primary-nav")?.remove();

  const header = element("header", { class: "topbar ng-global-header" });
  const brand = element("a", { class: "brand", href: route("index.html"), "aria-label": "NEXTGEN Home" }, "NEXTGEN");
  const search = element("form", { class: "search", id: "global-search", role: "search" });
  const input = element("input", { name: "q", type: "search", placeholder: "Search people and public posts", "aria-label": "Search NEXTGEN", autocomplete: "off" });
  const submit = element("button", { type: "submit", "aria-label": "Search NEXTGEN" }, "⌕");
  search.append(input, submit);

  const actions = element("div", { class: "header-actions" });
  actions.append(
    element("a", { href: route("messaging/") }, "Messages"),
    element("a", { href: route("notifications/"), class: "ng-notifications-link" }, "Notifications")
  );
  const account = element("button", { id: "account-toggle", class: "account-toggle", type: "button", "aria-expanded": "false", "aria-controls": "account-menu" }, "Account ▾");
  actions.append(account);

  const menu = element("div", { id: "account-menu", class: "account-menu", hidden: "" });
  menu.append(
    element("a", { href: route("profile/") }, "My profile"),
    element("a", { href: route("settings/") }, "Settings"),
    element("a", { href: route("more/") }, "More")
  );
  const signout = element("button", { id: "sign-out", type: "button" }, "Sign out");
  menu.append(signout);
  header.append(brand, search, actions, menu);

  const nav = element("nav", { class: "primary-nav ng-primary-nav", "aria-label": "Main navigation" });
  for (const [label, path] of items.map(([label, path]) => [label, path])) {
    const link = element("a", { href: route(path), ...(label === active ? { class: "active", "aria-current": "page" } : {}) }, label);
    nav.append(link);
  }
  document.body.prepend(nav);
  document.body.prepend(header);

  account.addEventListener("click", () => {
    const opening = menu.hidden;
    menu.hidden = !opening;
    account.setAttribute("aria-expanded", String(opening));
  });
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
    const query = input.value.trim();
    if (query) location.assign(route("search/") + "?q=" + encodeURIComponent(query));
  });

  signout.addEventListener("click", async () => {
    signout.disabled = true;
    try {
      if (!config.supabaseUrl || !config.supabasePublishableKey) throw new Error("Account service is not configured.");
      const db = createClient(config.supabaseUrl, config.supabasePublishableKey);
      const { error } = await db.auth.signOut();
      if (error) throw error;
      location.assign(route("auth.html"));
    } catch (error) {
      signout.disabled = false;
      signout.textContent = "Sign out failed — retry";
      console.error("NEXTGEN sign out failed", error);
    }
  });

  updateNotificationCount();
}

async function updateNotificationCount() {
  if (!config.supabaseUrl || !config.supabasePublishableKey) return;
  try {
    const db = createClient(config.supabaseUrl, config.supabasePublishableKey);
    const { data: { session } } = await db.auth.getSession();
    if (!session) return;
    const { count, error } = await db.from("user_notifications")
      .select("id", { count: "exact", head: true })
      .is("read_at", null);
    if (error) throw error;
    const link = document.querySelector(".ng-notifications-link");
    if (!link) return;
    link.querySelector(".ng-unread-count")?.remove();
    if (count > 0) link.append(element("span", { class: "count ng-unread-count", "aria-label": count + " unread notifications" }, String(count > 99 ? "99+" : count)));
  } catch (error) {
    // The global shell remains usable if unread-count access is unavailable.
    console.warn("NEXTGEN notification badge unavailable", error);
  }
}

buildShell();
