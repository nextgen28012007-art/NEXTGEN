import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const cfg = window.NEXTGEN_SUPABASE_CONFIG || {};
const app = document.getElementById("securityContent");
const gate = document.getElementById("securityGate");
const view = document.body.dataset.securityView || "overview";
let sb = null;
let snapshot = null;

const number = (value) => new Intl.NumberFormat().format(Number(value || 0));
const date = (value) => value ? new Date(value).toLocaleString() : "—";
const text = (value) => value === null || value === undefined || value === "" ? "—" : String(value);

function node(tag, className, content) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (content !== undefined) el.textContent = content;
  return el;
}
function panel(title, description) {
  const section = node("section", "security-panel");
  const heading = node("div", "security-panel-heading");
  heading.append(node("h2", "", title));
  if (description) heading.append(node("p", "", description));
  section.append(heading);
  return section;
}
function metric(label, value, note, state = "") {
  const card = node("article", "security-metric " + state);
  card.append(node("span", "security-metric-label", label));
  card.append(node("strong", "security-metric-value", value));
  if (note) card.append(node("small", "security-metric-note", note));
  return card;
}
function table(headers, rows) {
  const wrap = node("div", "security-table-wrap");
  const tableEl = node("table", "security-table");
  const thead = node("thead");
  const headRow = node("tr");
  headers.forEach((header) => headRow.append(node("th", "", header)));
  thead.append(headRow);
  tableEl.append(thead);
  const tbody = node("tbody");
  if (!rows.length) {
    const tr = node("tr");
    const td = node("td", "security-empty", "No records found.");
    td.colSpan = headers.length;
    tr.append(td);
    tbody.append(tr);
  } else {
    rows.forEach((values) => {
      const tr = node("tr");
      values.forEach((value) => {
        const td = node("td");
        if (value instanceof Node) td.append(value);
        else td.textContent = text(value);
        tr.append(td);
      });
      tbody.append(tr);
    });
  }
  tableEl.append(tbody);
  wrap.append(tableEl);
  return wrap;
}
function pill(label, kind = "neutral") {
  return node("span", "security-pill " + kind, label);
}
function externalLink(label, href) {
  const a = node("a", "security-link", label);
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}
function showGate(message, kind = "") {
  gate.hidden = false;
  gate.className = "security-panel security-gate " + kind;
  gate.textContent = message;
  app.hidden = true;
}
function renderOverview() {
  const d = snapshot.database || {}, t = snapshot.tables || {}, p = snapshot.policies || {};
  const f = snapshot.functions || {}, st = snapshot.storage || {}, a = snapshot.audit || {};
  const cards = node("div", "security-metrics");
  cards.append(
    metric("Public tables", number(t.public_total), "In exposed application schema"),
    metric("RLS enabled", number(t.public_rls_enabled) + " / " + number(t.public_total), "Public table protection"),
    metric("RLS disabled", number(t.public_rls_disabled), "Expected: 0", Number(t.public_rls_disabled) ? "warning" : "success"),
    metric("Private client grants", number(t.private_client_grants), "Expected: 0", Number(t.private_client_grants) ? "warning" : "success"),
    metric("Security-definer functions", number(f.public_security_definer_count), "Manual review required"),
    metric("Audit events", number(a.total_events), "Server-recorded audit history")
  );
  app.append(cards);
  const health = panel("Protection summary", "Database checks returned by the Owner-only, MFA-protected diagnostics function.");
  const checks = [
    ["Public tables with RLS disabled", t.public_rls_disabled, "0", Number(t.public_rls_disabled) === 0],
    ["Public RLS tables without policies", p.public_tables_without_policies, "0", Number(p.public_tables_without_policies) === 0],
    ["Private tables granted to client roles", t.private_client_grants, "0", Number(t.private_client_grants) === 0]
  ];
  const list = node("div", "security-check-list");
  checks.forEach(([label, value, expected, ok]) => {
    const row = node("div", "security-check-row");
    row.append(node("span", "", label), node("strong", "", number(value)));
    row.append(pill(ok ? "As expected" : "Review required", ok ? "success" : "warning"));
    list.append(row);
  });
  health.append(list);
  app.append(health);

  const access = panel("Public API access", "Anonymous table grants are not automatically vulnerabilities; RLS policies must also be reviewed.");
  const anonNames = Array.isArray(t.public_anon_access_tables) ? t.public_anon_access_tables : [];
  const chips = node("div", "security-chips");
  anonNames.forEach((name) => chips.append(pill(name, "neutral")));
  if (!anonNames.length) chips.append(pill("No anonymous table grants", "success"));
  access.append(chips);
  access.append(node("p", "security-muted", "Public anonymous table grants found: " + number(anonNames.length)));
  app.append(access);

  const recent = panel("Recent audit events", "Latest 8 entries from the private server-side audit log.");
  const rows = (a.recent_events || []).slice(0, 8).map((event) => [
    event.action_code,
    (event.target_type || "—") + (event.target_id ? " · " + event.target_id : ""),
    event.actor_user_id || "System",
    date(event.created_at)
  ]);
  recent.append(table(["Action", "Target", "Actor", "Time"], rows));
  recent.append(externalLink("Open full audit history →", "audit.html"));
  app.append(recent);
  app.append(node("p", "security-last-checked", "Database version " + text(d.version) + " · Checked " + date(d.checked_at)));
}
function renderDatabase() {
  const d = snapshot.database || {}, t = snapshot.tables || {}, p = snapshot.policies || {}, st = snapshot.storage || {};
  const stats = panel("Database overview", "Read-only diagnostics from the live PostgreSQL catalog.");
  const grid = node("div", "security-metrics");
  grid.append(
    metric("PostgreSQL version", text(d.version), "Live database engine"),
    metric("Public tables", number(t.public_total), "All exposed application tables"),
    metric("Public RLS enabled", number(t.public_rls_enabled), "Tables with Row Level Security"),
    metric("Private tables", number(t.private_total), "Non-exposed internal schema"),
    metric("Private RLS enabled", number(t.private_rls_enabled), "Internal data protection"),
    metric("Public policies", number(p.public_policy_count), "Policies across public tables")
  );
  stats.append(grid);
  app.append(stats);

  const checks = panel("Database protection checks", "A private schema table with no RLS policy is not automatically an issue when the schema is not exposed and client roles have no table grants.");
  checks.append(table(["Check", "Current", "Expected / interpretation"], [
    ["Public tables without RLS", number(t.public_rls_disabled), "0"],
    ["Public RLS tables without policies", number(p.public_tables_without_policies), "Review each table"],
    ["Private tables with client grants", number(t.private_client_grants), "0"],
    ["Storage object policies", number(p.storage_object_policy_count), "Review bucket-by-bucket"]
  ]));
  app.append(checks);

  const storage = panel("Storage buckets", "Public buckets can be read without signing in. Confirm each public bucket is intended for public content.");
  const buckets = Array.isArray(st.buckets) ? st.buckets : [];
  storage.append(table(["Bucket", "Visibility", "Max file size", "Allowed MIME types"], buckets.map((b) => [
    b.name,
    pill(b.public ? "Public" : "Private", b.public ? "warning" : "success"),
    b.file_size_limit ? number(Math.round(Number(b.file_size_limit) / 1024)) + " KB" : "Platform default",
    Array.isArray(b.allowed_mime_types) ? b.allowed_mime_types.join(", ") : "Any (review)"
  ])));
  app.append(storage);

  const publicNames = Array.isArray(t.public_anon_access_tables) ? t.public_anon_access_tables : [];
  if (publicNames.includes("home_feed_posts")) {
    const warning = panel("Public Home Feed visibility", "Home Feed posts, comments and likes currently have anonymous read access protected by RLS policies. The current posts table has no audience column, so treat Home Feed content as public—not friends-only or private.");
    warning.append(pill("Public-read content", "warning"));
    app.append(warning);
  }

  const links = panel("Supabase project tools", "Open the official project dashboard for deeper checks and configuration. These links do not change settings.");
  links.append(externalLink("Database → Advisors ↗", "https://supabase.com/dashboard/project/pmxplsuezcyxcvypvkmt/database/advisors"));
  links.append(externalLink("Database → Tables ↗", "https://supabase.com/dashboard/project/pmxplsuezcyxcvypvkmt/editor"));
  links.append(externalLink("API → Data API settings ↗", "https://supabase.com/dashboard/project/pmxplsuezcyxcvypvkmt/integrations/data_api/settings"));
  links.append(externalLink("Auth → Security settings ↗", "https://supabase.com/dashboard/project/pmxplsuezcyxcvypvkmt/auth/policies"));
  app.append(links);
  app.append(node("p", "security-last-checked", "Last checked " + date(d.checked_at)));
}
function renderAccess() {
  const f = snapshot.functions || {}, t = snapshot.tables || {};
  const section = panel("Public SECURITY DEFINER functions", "These functions run with their owner's database privileges. They are not automatically unsafe, but each client-callable function needs a documented authorization check.");
  const funcs = Array.isArray(f.public_security_definer_functions) ? f.public_security_definer_functions : [];
  section.append(table(["Function", "Arguments", "search_path", "anon EXECUTE", "authenticated EXECUTE"], funcs.map((fn) => [
    fn.name,
    fn.arguments || "—",
    fn.search_path,
    pill(fn.anon_execute ? "Granted" : "Blocked", fn.anon_execute ? "warning" : "success"),
    pill(fn.authenticated_execute ? "Granted" : "Blocked", fn.authenticated_execute ? "warning" : "neutral")
  ])));
  section.append(node("p", "security-muted", "Supabase Advisor may flag authenticated SECURITY DEFINER functions for manual review. Review function body, auth.uid() checks, search_path, returned fields and grants before changing them."));
  app.append(section);

  const tables = panel("Client table grants", "Table grants determine whether a role can reach a table; RLS determines which rows it can access.");
  const anonNames = Array.isArray(t.public_anon_access_tables) ? t.public_anon_access_tables : [];
  tables.append(node("p", "security-muted", "Anonymous role can access " + number(anonNames.length) + " public table(s):"));
  const chips = node("div", "security-chips");
  anonNames.forEach((name) => chips.append(pill(name, "neutral")));
  if (!anonNames.length) chips.append(pill("None", "success"));
  tables.append(chips);
  tables.append(node("p", "security-muted", "Private schema tables with any anon/authenticated table grant: " + number(t.private_client_grants) + " (expected 0)."));
  app.append(tables);

  const role = panel("Role and permission management", "Manage platform roles on the existing protected page. All changes remain server-enforced and MFA-gated.");
  role.append(externalLink("Open Role Management →", "../roles.html"));
  app.append(role);
}
function renderAudit() {
  const a = snapshot.audit || {};
  const section = panel("Audit history", number(a.total_events) + " event(s) recorded. This view shows the latest 50 server-side entries.");
  const events = Array.isArray(a.recent_events) ? a.recent_events : [];
  section.append(table(["ID", "Action", "Target", "Actor", "Time"], events.map((event) => [
    event.id,
    event.action_code,
    (event.target_type || "—") + (event.target_id ? " · " + event.target_id : ""),
    event.actor_user_id || "System",
    date(event.created_at)
  ])));
  app.append(section);
  app.append(node("p", "security-muted", "Audit metadata is intentionally not shown here to reduce accidental exposure of sensitive information."));
}
function render() {
  document.querySelectorAll("[data-nav]").forEach((link) => {
    const active = link.dataset.nav === view;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
  });
  gate.hidden = true;
  app.hidden = false;
  app.replaceChildren();
  if (view === "database") renderDatabase();
  else if (view === "access") renderAccess();
  else if (view === "audit") renderAudit();
  else renderOverview();
}
async function init() {
  if (!cfg.url || !cfg.publishableKey || cfg.publishableKey.includes("PASTE_")) {
    showGate("Supabase public configuration is missing. The Owner Security Center remains locked.");
    return;
  }
  sb = createClient(cfg.url, cfg.publishableKey, { auth: { persistSession: true, autoRefreshToken: true } });
  sb.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT" && !session?.user) location.replace("../../account/auth.html");
  });
  const { data, error } = await sb.auth.getUser();
  if (error || !data?.user) {
    showGate("Sign in is required. Continue through the secure NEXTGEN login page.");
    const link = externalLink("Open secure sign in →", "../../account/auth.html");
    gate.append(document.createTextNode(" "));
    gate.append(link);
    return;
  }
  const { data: result, error: rpcError } = await sb.rpc("owner_security_snapshot");
  if (rpcError || !result) {
    showGate("Access denied or security diagnostics are not installed yet. Owner access and verified authenticator are required. " + (rpcError?.message || ""));
    const link = externalLink("Open Owner Dashboard →", "../index.html");
    gate.append(document.createTextNode(" "));
    gate.append(link);
    return;
  }
  snapshot = result;
  render();
}
document.getElementById("securitySignOut").addEventListener("click", async () => {
  if (!sb) return;
  const { error } = await sb.auth.signOut();
  if (error) {
    showGate("Could not sign out: " + error.message, "warning");
    return;
  }
  location.replace("../../account/auth.html");
});
init().catch((error) => {
  console.error("NEXTGEN Owner Security Center failed", error);
  showGate("Security diagnostics could not be loaded. Refresh and try again.", "warning");
});
