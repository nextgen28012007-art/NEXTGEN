import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm";

const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const app = document.querySelector("#app");
const toast = document.querySelector("#toast");
let supabase;

function notify(message, kind = "") {
  toast.textContent = message;
  toast.className = "toast show " + kind;
  window.setTimeout(() => toast.className = "toast", 3000);
}
function el(tag, cls, value) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (value !== undefined && value !== null) node.textContent = String(value);
  return node;
}
function money(amount, currency) {
  return new Intl.NumberFormat("en-BD", { style: "currency", currency: currency || "BDT", maximumFractionDigits: 2 }).format(Number(amount));
}
function header() {
  const top = el("header", "top");
  const brand = el("a", "brand");
  brand.href = "../index.html";
  const logo = el("img", "brand-logo");
  logo.src = "../assets/brand/nextgen-logo.svg";
  logo.alt = "NEXTGEN";
  brand.append(logo);
  const nav = el("nav");
  const links = [["Owner Dashboard", "index.html"], ["Role Management", "roles.html"], ["Account Requests", "account-requests.html"], ["Community Moderation", "community-moderation.html"]];
  links.forEach(([label, href]) => { const a = el("a", "", label); a.href = href; nav.append(a); });
  top.append(brand, nav);
  return top;
}
function showError(message) {
  app.replaceChildren(header());
  const card = el("section", "card");
  card.append(el("span", "eyebrow", "OWNER PAYMENT REVIEW"), el("h1", "", "Access unavailable"), el("p", "error", message));
  const back = el("a", "primary", "Return to Owner Dashboard →");
  back.href = "index.html";
  card.append(back);
  app.append(card);
}
function renderRequest(request) {
  const card = el("article", "card");
  const heading = el("div", "section-head");
  const title = el("h2", "", request.plan_name || request.plan_code);
  const status = el("span", "tag", request.status === "created" ? "PENDING VERIFICATION" : request.status.toUpperCase().replaceAll("_", " "));
  heading.append(title, status);
  const details = el("div", "grid");
  [
    ["Account", (request.display_name || "NEXTGEN Member") + " · " + (request.email || request.user_id)],
    ["Amount", money(request.amount, request.currency)],
    ["Provider", String(request.provider || "").toUpperCase()],
    ["Transaction ID", request.customer_reference || "Not supplied"],
    ["Submitted", new Date(request.created_at).toLocaleString()],
    ["Request ID", request.id]
  ].forEach(([label, value]) => {
    const item = el("div", "card");
    item.append(el("small", "muted", label), el("strong", "", value));
    details.append(item);
  });
  card.append(heading, details);
  if (["created", "pending", "under_review"].includes(request.status)) {
    const noteLabel = el("div", "field");
    const note = el("textarea");
    note.id = "review-note-" + request.id;
    note.rows = 2;
    note.maxLength = 1000;
    note.placeholder = "Add a short note for the audit record…";
    const noteTitle = el("label", "", "Review note (optional)");
    noteTitle.htmlFor = note.id;
    noteLabel.append(noteTitle, note);
    const actions = el("div", "inline-actions");
    const approve = el("button", "primary", "Approve & activate subscription");
    const reject = el("button", "danger", "Reject request");
    approve.type = reject.type = "button";
    approve.addEventListener("click", () => review(request.id, "approve", note.value, approve));
    reject.addEventListener("click", () => review(request.id, "reject", note.value, reject));
    actions.append(approve, reject);
    card.append(noteLabel, actions);
  } else if (request.reviewer_note) {
    card.append(el("p", "muted", "Review note: " + request.reviewer_note));
  }
  return card;
}
async function review(id, decision, note, button) {
  const message = decision === "approve"
    ? "Approve this request? The subscription will start immediately after approval. Confirm the TrxID against the official provider record first."
    : "Reject this payment request?";
  if (!window.confirm(message)) return;
  button.disabled = true;
  const oldText = button.textContent;
  button.textContent = "Saving…";
  try {
    const { error } = await supabase.rpc("review_payment_request", {
      target_request_id: id,
      decision,
      review_note: note.trim() || null
    });
    if (error) throw error;
    notify(decision === "approve" ? "Payment approved. Subscription activated." : "Payment request rejected.");
    await loadQueue();
  } catch (error) {
    button.disabled = false;
    button.textContent = oldText;
    notify(error?.message || "Could not update payment request. Check the connection and refresh.", "error");
  }
}
async function loadQueue() {
  const { data, error } = await supabase.rpc("list_payment_requests", { p_limit: 100 });
  if (error) { showError(error.message || "MFA-verified Owner access is required."); return; }
  app.replaceChildren(header());
  const hero = el("section", "hero");
  hero.append(el("div", "", ""));
  const copy = hero.firstChild;
  copy.append(el("span", "eyebrow", "OWNER CONTROL CENTER"), el("h1", "", "Payment Review"), el("p", "", "Review manual bKash, Nagad and Rocket payment requests. TrxIDs are not verified automatically."));
  const refresh = el("button", "secondary", "Refresh");
  refresh.type = "button";
  refresh.addEventListener("click", loadQueue);
  hero.append(refresh);
  app.append(hero);
  const notice = el("div", "notice", "Before approving, verify the transaction in the official provider/merchant record. Never approve based only on a screenshot or the customer's submitted TrxID.");
  app.append(notice);
  const rows = Array.isArray(data) ? data : [];
  app.append(el("h2", "", "Recent payment requests · " + rows.length));
  if (!rows.length) {
    app.append(el("section", "card", "No payment requests have been submitted yet."));
    return;
  }
  const list = el("div", "grid");
  rows.forEach(row => list.append(renderRequest(row)));
  app.append(list);
}
async function start() {
  if (!cfg.url || !cfg.publishableKey) { showError("Supabase public configuration is missing."); return; }
  supabase = createClient(cfg.url, cfg.publishableKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) { location.href = "../account/auth.html?next=owner-admin"; return; }
  await loadQueue();
}
start().catch(error => showError(error?.message || "Could not load payment review."));
