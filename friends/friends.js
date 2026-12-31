import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const sb = cfg.url && cfg.publishableKey ? createClient(cfg.url, cfg.publishableKey) : null;
const $ = (id) => document.getElementById(id);
const PAGE_SIZE = 50;
let user = null;
let activeList = "requests";
let requestDirection = "incoming";
let searchTimer = null;
let searchSequence = 0;
let listOffset = 0;
let listHasMore = false;
let realtimeChannel = null;

function element(tag, className, value) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (value !== undefined) item.textContent = value;
  return item;
}
function toast(message, error = false) {
  const status = $("socialStatus");
  status.textContent = message;
  status.dataset.state = error ? "error" : "success";
}
function avatar(person) {
  const wrap = element("span", "social-avatar", (person.display_name || person.username || "N").trim().slice(0, 1).toUpperCase());
  if (person.avatar_path && sb) {
    const url = sb.storage.from("profile-media").getPublicUrl(person.avatar_path).data.publicUrl;
    const image = element("img");
    image.src = url;
    image.alt = "";
    image.loading = "lazy";
    image.onerror = () => image.remove();
    wrap.replaceChildren(image);
  }
  return wrap;
}
function personCard(person, actions = []) {
  const card = element("article", "social-person");
  if (person.user_id) card.dataset.userId = person.user_id;
  const identity = element("div", "social-identity");
  identity.append(avatar(person));
  const details = element("div", "social-person-copy");
  details.append(
    element("strong", "", person.display_name || "NEXTGEN user"),
    element("small", "", person.username ? "@" + person.username : "NEXTGEN member")
  );
  identity.append(details);
  card.append(identity);
  const controls = element("div", "social-person-actions");
  actions.forEach(({ label, action, danger = false, disabled = false }) => {
    const button = element("button", danger ? "social-button danger" : "social-button", label);
    button.type = "button";
    button.disabled = disabled;
    button.addEventListener("click", () => action(person, button));
    controls.append(button);
  });
  if (actions.length) card.append(controls);
  return card;
}
function setActiveTab(name) {
  activeList = name;
  document.querySelectorAll("[data-social-tab]").forEach((button) => {
    const active = button.dataset.socialTab === name;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
  $("socialSearchPanel").hidden = name !== "search";
  $("socialRequestsPanel").hidden = name !== "requests";
  $("socialListPanel").hidden = !["friends", "followers", "following", "blocked"].includes(name);
  $("socialSearch").value = "";
  $("socialSearchResults").replaceChildren();
  searchSequence += 1;
  listOffset = 0;
  listHasMore = false;
  $("loadMoreSocial").hidden = true;
  if (name === "search") $("socialSearch").focus();
  if (name === "requests") loadRequests();
  else if (["friends", "followers", "following", "blocked"].includes(name)) loadPeople(name, false);
}
function emptyMessage(text) {
  return element("p", "social-empty", text);
}
async function refreshCounts() {
  const { data, error } = await sb.rpc("get_social_counts");
  if (error) {
    console.error("Social graph counts failed", error);
    return;
  }
  const counts = data?.[0] || {};
  $("countFriends").textContent = String(counts.friends || 0);
  $("countRequests").textContent = String(counts.incoming_requests || 0);
  $("countFollowers").textContent = String(counts.followers || 0);
  $("countFollowing").textContent = String(counts.following || 0);
  $("countBlocked").textContent = String(counts.blocked || 0);
}
async function searchUsers() {
  const query = $("socialSearch").value.trim();
  const sequence = ++searchSequence;
  const root = $("socialSearchResults");
  root.replaceChildren();
  if (query.length < 2) {
    root.append(emptyMessage("Enter at least 2 characters to search."));
    return;
  }
  root.append(emptyMessage("Searching NEXTGEN users…"));
  const { data, error } = await sb.rpc("search_social_users", { p_query: query });
  if (sequence !== searchSequence) return;
  root.replaceChildren();
  if (error) {
    root.append(emptyMessage("Search is unavailable. Refresh and try again."));
    console.error("Social user search failed", error);
    return;
  }
  if (!data?.length) {
    root.append(emptyMessage("No matching users found."));
    return;
  }
  data.forEach((person) => {
    const actions = [];
    if (person.friendship_status === "friends") {
      actions.push({ label: "Friends", disabled: true, action: () => {} });
    } else if (person.friendship_status === "request_sent") {
      actions.push({ label: "Request sent", disabled: true, action: () => {} });
    } else if (person.friendship_status === "request_received") {
      actions.push({ label: "View request", action: () => setActiveTab("requests") });
    } else {
      actions.push({ label: "Add friend", action: sendFriendRequest });
    }
    actions.push({
      label: person.is_following ? "Unfollow" : "Follow",
      action: person.is_following ? unfollowPerson : followPerson
    });
    actions.push({ label: "Block", danger: true, action: blockPerson });
    root.append(personCard(person, actions));
  });
}
async function sendFriendRequest(person, button) {
  button.disabled = true;
  const { error } = await sb.from("social_friend_requests").insert({
    requester_id: user.id,
    recipient_id: person.user_id
  });
  if (error) {
    toast(error.code === "23505" ? "A request or friendship already exists." : "Friend request could not be sent.", true);
    button.disabled = false;
    return;
  }
  toast("Friend request sent.");
  await searchUsers();
  await refreshCounts();
}
async function followPerson(person, button) {
  button.disabled = true;
  const { error } = await sb.from("user_follows").insert({
    follower_id: user.id,
    following_id: person.user_id
  });
  if (error && error.code !== "23505") {
    toast("Could not follow this user.", true);
    button.disabled = false;
    return;
  }
  toast("You are now following this user.");
  if (activeList === "search") await searchUsers();
  else if (["friends", "followers", "following", "blocked"].includes(activeList)) await loadPeople(activeList, false);
  await refreshCounts();
}
async function unfollowPerson(person, button) {
  button.disabled = true;
  const { error } = await sb.from("user_follows")
    .delete().eq("follower_id", user.id).eq("following_id", person.user_id);
  if (error) {
    toast("Could not unfollow this user.", true);
    button.disabled = false;
    return;
  }
  toast("User unfollowed.");
  if (activeList === "search") await searchUsers();
  else await loadPeople(activeList, false);
  await refreshCounts();
}
async function blockPerson(person, button) {
  if (!window.confirm("Block " + (person.display_name || "this user") + "? This also removes existing friend and follow connections.")) return;
  button.disabled = true;
  const { error } = await sb.from("user_blocks").insert({
    blocker_id: user.id,
    blocked_id: person.user_id
  });
  if (error && error.code !== "23505") {
    const cooldownActive = String(error.message || "").includes("BLOCK_COOLDOWN_ACTIVE");
    toast(cooldownActive
      ? "You can block this user again 16 hours after unblocking."
      : "Could not block this user.", true);
    button.disabled = false;
    return;
  }
  toast("User blocked. Existing social connections were removed.");
  if (activeList === "search") await searchUsers();
  else await loadPeople(activeList, false);
  await refreshCounts();
}
async function unblockPerson(person, button) {
  button.disabled = true;
  const { error } = await sb.from("user_blocks")
    .delete().eq("blocker_id", user.id).eq("blocked_id", person.user_id);
  if (error) {
    toast("Could not unblock this user.", true);
    button.disabled = false;
    return;
  }
  toast("User unblocked.");
  await loadPeople("blocked", false);
  await refreshCounts();
}
async function unfriendPerson(person, button) {
  button.disabled = true;
  const { data, error } = await sb.from("social_friend_requests")
    .delete()
    .eq("status", "accepted")
    .or("and(requester_id.eq." + user.id + ",recipient_id.eq." + person.user_id + "),and(requester_id.eq." + person.user_id + ",recipient_id.eq." + user.id + ")");
  if (error) {
    toast("Could not remove this friend.", true);
    button.disabled = false;
    return;
  }
  toast("Friend removed.");
  await loadPeople("friends", false);
  await refreshCounts();
}
async function respondRequest(request, button, status) {
  button.disabled = true;
  const { error } = await sb.from("social_friend_requests")
    .update({ status })
    .eq("id", request.request_id)
    .eq("recipient_id", user.id)
    .eq("status", "pending");
  if (error) {
    toast("Could not update this request.", true);
    button.disabled = false;
    return;
  }
  toast(status === "accepted" ? "Friend request accepted." : "Friend request declined.");
  await loadRequests();
  await refreshCounts();
}
async function cancelRequest(request, button) {
  button.disabled = true;
  const { error } = await sb.from("social_friend_requests")
    .delete().eq("id", request.request_id).eq("requester_id", user.id).eq("status", "pending");
  if (error) {
    toast("Could not cancel this request.", true);
    button.disabled = false;
    return;
  }
  toast("Friend request cancelled.");
  await loadRequests();
}
async function loadRequests() {
  const root = $("socialRequestsList");
  root.replaceChildren(emptyMessage("Loading requests…"));
  const { data, error } = await sb.rpc("list_social_requests", {
    p_direction: requestDirection, p_limit: PAGE_SIZE, p_offset: 0
  });
  root.replaceChildren();
  if (error) {
    root.append(emptyMessage("Friend requests could not be loaded."));
    console.error("Social requests failed", error);
    return;
  }
  if (!data?.length) {
    root.append(emptyMessage(requestDirection === "incoming" ? "No incoming friend requests." : "No sent requests."));
    return;
  }
  data.forEach((request) => {
    const actions = requestDirection === "incoming"
      ? [
          { label: "Accept", action: (person, button) => respondRequest(request, button, "accepted") },
          { label: "Decline", danger: true, action: (person, button) => respondRequest(request, button, "rejected") }
        ]
      : [{ label: "Cancel request", danger: true, action: cancelRequest }];
    root.append(personCard(request, actions));
  });
}
async function loadPeople(list, append) {
  const root = $("socialPeopleList");
  const headings = { friends: "Friends", followers: "Followers", following: "Following", blocked: "Blocked Users" };
  $("socialListHeading").textContent = headings[list] || "Connections";
  if (!append) {
    root.replaceChildren(emptyMessage("Loading…"));
    listOffset = 0;
  }
  const { data, error } = await sb.rpc("list_social_people", {
    p_list: list, p_limit: PAGE_SIZE, p_offset: listOffset
  });
  if (error) {
    if (!append) root.replaceChildren();
    root.append(emptyMessage("This list could not be loaded."));
    console.error("Social people list failed", error);
    return;
  }
  if (!append) root.replaceChildren();
  if (!data?.length && !append) {
    const labels = { friends: "You have no friends yet.", followers: "No followers yet.", following: "You are not following anyone yet.", blocked: "You have not blocked anyone." };
    root.append(emptyMessage(labels[list]));
  }
  data?.forEach((person) => {
    let actions = [];
    if (list === "friends") actions = [
      { label: "Unfriend", danger: true, action: unfriendPerson },
      { label: person.is_following ? "Unfollow" : "Follow", action: person.is_following ? unfollowPerson : followPerson },
      { label: "Block", danger: true, action: blockPerson }
    ];
    else if (list === "followers") actions = [
      { label: person.is_following ? "Following" : "Follow back", disabled: !!person.is_following, action: followPerson },
      { label: "Block", danger: true, action: blockPerson }
    ];
    else if (list === "following") actions = [
      { label: "Unfollow", danger: true, action: unfollowPerson },
      { label: "Block", danger: true, action: blockPerson }
    ];
    else if (list === "blocked") actions = [
      { label: "Unblock", action: unblockPerson }
    ];
    root.append(personCard(person, actions));
  });
  listOffset += data?.length || 0;
  listHasMore = (data?.length || 0) === PAGE_SIZE;
  $("loadMoreSocial").hidden = !listHasMore;
}
function showSignedOut() {
  $("socialWorkspace").hidden = true;
  $("socialSignedOut").hidden = false;
}
async function init() {
  if (!sb) {
    showSignedOut();
    return;
  }
  const { data, error } = await sb.auth.getUser();
  user = data?.user || null;
  if (error || !user) {
    showSignedOut();
    return;
  }
  $("socialWorkspace").hidden = false;
  await refreshCounts();
  await loadRequests();
  const requestedTab = location.hash.replace("#", "");
  const hashTabs = { friends: "friends", followers: "followers", following: "following", requests: "requests", blocked: "blocked", search: "search", "find-people": "search" };
  if (hashTabs[requestedTab]) setActiveTab(hashTabs[requestedTab]);
  realtimeChannel = sb.channel("social-graph-" + user.id)
    .on("postgres_changes", { event: "*", schema: "public", table: "social_friend_requests", filter: "requester_id=eq." + user.id }, refreshSocialData)
    .on("postgres_changes", { event: "*", schema: "public", table: "social_friend_requests", filter: "recipient_id=eq." + user.id }, refreshSocialData)
    .on("postgres_changes", { event: "*", schema: "public", table: "user_follows", filter: "follower_id=eq." + user.id }, refreshSocialData)
    .on("postgres_changes", { event: "*", schema: "public", table: "user_follows", filter: "following_id=eq." + user.id }, refreshSocialData)
    .on("postgres_changes", { event: "*", schema: "public", table: "user_blocks", filter: "blocker_id=eq." + user.id }, refreshSocialData)
    .subscribe();
  sb.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT" && !session?.user) location.replace("../account/auth.html");
  });
}
let refreshTimer;
function refreshSocialData() {
  window.clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(async () => {
    await refreshCounts();
    if (activeList === "requests") await loadRequests();
    else if (["friends", "followers", "following", "blocked"].includes(activeList)) await loadPeople(activeList, false);
    else if (activeList === "search" && $("socialSearch").value.trim().length >= 2) await searchUsers();
  }, 250);
}

document.querySelectorAll("[data-social-tab]").forEach((button) =>
  button.addEventListener("click", () => setActiveTab(button.dataset.socialTab))
);
document.querySelectorAll("[data-request-direction]").forEach((button) =>
  button.addEventListener("click", () => {
    requestDirection = button.dataset.requestDirection;
    document.querySelectorAll("[data-request-direction]").forEach((item) => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    loadRequests();
  })
);
$("socialSearch").addEventListener("input", () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(searchUsers, 300);
});
$("loadMoreSocial").addEventListener("click", () => loadPeople(activeList, true));
$("refreshSocial").addEventListener("click", async () => {
  await refreshCounts();
  if (activeList === "requests") await loadRequests();
  else if (activeList === "search") await searchUsers();
  else await loadPeople(activeList, false);
  toast("Social connections refreshed.");
});
init().catch((error) => {
  console.error("NEXTGEN Friends initialization failed", error);
  toast("Friends could not be initialized.", true);
});
