# NEXTGEN User Panel — Implementation Status
Updated: 2026-12-30
Branch: `build/new-user-panel-from-architecture`

This document tracks code added on the implementation branch. It is not a test report and does not claim that every feature is production-ready.

## Implemented in this work session
- Active account destinations: Settings, Security, Privacy, Activity and Help & Support. Subscription & Payment is deferred by the Owner and excluded from active User Panel scope.
- Settings uses the verified `user_profiles` and `user_notification_preferences` tables, validates display name/username, shows signed-in email context, tracks unsaved changes, supports Cancel/reset, and reports pending/success/failure states. Confirmed email-change requests and persistent appearance/accessibility preferences (NEXTGEN Sky Blue/system mode, high contrast, reduced motion, large text) are implemented; the account-preferences migration is committed to this branch but not applied live.
- Security page supports password recovery, Supabase Auth TOTP enrollment (QR/manual setup key), challenge/verification, verified-factor listing/removal with code confirmation, current sign-in summary, active session inventory via a self-only Auth sessions RPC, and signing out other sessions while preserving the current session. The branch migration adds opt-in AAL2 restrictive policies across RLS-enabled public tables and Storage objects, and explicit AAL checks to public RPC wrappers that invoke SECURITY DEFINER implementations; it is not applied to live Supabase yet.
- Privacy page reads/writes the two live-verified preferences (profile discoverability and product personalization), provides per-field profile visibility and default post-audience controls, exports available account data locally (including account status requests), and supports account deactivation/deletion request submission, history and cancellation. Friends-list visibility is also stored and enforced through the member-profile friends-list RPC. The profile-completion migration is branch-only and remains unapplied.
- Activity page reads the signed-in user's own `account_activity` records.
- Subscription and payment routes remain deferred/inactive for the current scope; no further subscription or checkout work is authorized at this stage.
- More menu groups account/connections, discovery and account/preferences destinations; Dashboard and Subscription Management are intentionally excluded from the general More menu.
- Business workspace router for Overview, Store Profile, Products, Inventory, Orders, Customers, Invoices, Services, Team & Access, Reports and Settings. Products support add/edit/archive/restore; customers support add/edit; reports support date/status filtering and local CSV export.
- Business workspace uses verified workspace and business RPCs/tables. Order creation uses the transactional `create_business_order` RPC; status changes use `update_business_order_status`. Team changes call the MFA-gated `manage_business_workspace_member` RPC. Services supports one service profile per workspace with manager-only database policy enforcement. Invoices supports printable order-record previews from existing orders/items/customers; these are clearly labeled as previews, not issued tax invoices.
- Community workspace routes are present for Feed, Topics & Q&A, Discover, My Activity and Groups. Feed/Topics support paginated posts, own-post edit/delete, comments, reactions and post reporting; Discover supports search and type filters. Groups support discovery, creation, public joining, private join requests, leaving, owner approval/removal and group posts through the branch-only community-groups migration.
- Design Editor supports local SVG editing/export, starter templates and local-only asset preview. Exports download in the browser and are not uploaded.
- Design project persistence is intentionally paused because automatic 48-hour deletion of project records/assets/caches has not been verified.
- Education workspace lists published Owner-curated class resources and supports learner enrollment; results read the signed-in user's quiz-attempt records.
- Education AI and new practice-test creation remain unavailable because a dedicated question-generation endpoint and test/question definition schema were not found. The Education AI page preserves the restricted scope and does not use the disabled general AI chat.
- Friends workspace now includes Find People, Followers, Following and Blocked tabs via privacy-aware RPCs. Find People and relationship lists link to public member profiles. The database enforces the 16-hour re-block cooldown after unblock.
- Search for people uses `search_social_users` rather than querying profile rows directly; people results now link to the minimal public member profile. Friends/Find People rows also link to that profile; posts remain subject to the post table's RLS.
- Added a post detail page with comments/replies, own-post edit/delete and copy-link sharing. Copy-link does not widen the post audience.
- Added a minimal public member profile that only displays fields returned by the privacy-aware search RPC; it resolves by username or exact display name when username is not set.

## Known gaps before calling the User Panel complete
- No tests or CI were run during this implementation phase, per the requested build-first workflow. The Education video-link rendering issue was corrected so unsupported/non-YouTube URLs show an unavailable state instead of opening a placeholder link.
- Subscription & Payment is deferred and excluded from active User Panel scope by Owner instruction.
- Account, Security and Authentication implementation is complete in branch code. The account-preferences/session-inventory/AAL2 migration must be reviewed and applied before those database-backed additions can run; browser runtime and MFA end-to-end verification remain outstanding.
- Education track taxonomy is absent from the current class schema; published resources are shown without inventing track classifications.
- Education AI generation and actual assessment/test creation are blocked by missing approved backend capability/schema. Unsupported class-video URLs are now shown as unavailable rather than linked to a placeholder.
- Community Groups, memberships and group posts are implemented in branch code with migration `20261230200000_community_groups.sql` and an RLS test file; this migration has not been applied, so Groups remain unavailable in the live database until reviewed and applied.
- Design project persistence is blocked until the 48-hour automatic cleanup job covers project records and related assets/caches.
- Dedicated business invoice header/line-item tables are absent; the current invoice feature prints order records only and does not create or issue tax invoices.
- Dedicated issued-invoice tables and issue workflow remain absent; the current invoice page is a clearly labelled printable order preview. Stock-adjustment history also remains absent. These require a new reviewed migration and transactional backend workflow.
- Profile tabs and field-level visibility are implemented in branch code using the profile-completion migration contract; the migration is not applied to live Supabase, so live privacy enforcement remains pending.
- Global Search includes People, Posts and Features. Additional Community/Business/Course scopes need approved, privacy-filtered data sources.

- Notification destination routing/category filters need further completion.

## Safety and release boundaries
- No Admin, Owner, Super Admin or Moderator panel/routes were added.
- Developer and Tools modules were not reintroduced.
- Legacy/old source files were not intentionally edited; only the new `user-panel` implementation files and this status document were changed.
- No live Supabase schema changes, Cloudflare changes, merge or production deployment were performed. Branch-only migrations remain unapplied pending Owner review/approval.
- Do not mark this branch complete until the remaining gaps are resolved and the Owner tests features one by one.


## More, Account Settings & Security update — 2026-12-30
- More menu was regrouped into Account & Connections, Discover, and Account & Preferences. Dashboard and Subscription Management are intentionally not shown in the general More menu.
- Account Settings now supports unsaved-change tracking, Cancel/reset, field validation and robust save/error states using the existing profile and notification preference records.
- Security now includes TOTP enrollment, QR/manual setup key, verification, factor management, password recovery, current sign-in summary and revoke-other-sessions action. The UI explicitly states that full device-by-device session inventory is not available through this browser client.
- JavaScript parse checks passed; duplicate HTML IDs were not found. No browser runtime tests or live Supabase verification were performed. No Supabase changes, merge or production deployment.


## Account, Security, Authentication & Business update — 2026-12-30
- Account Settings now includes a confirmed email-change request through Supabase Auth. Appearance/accessibility preferences remain pending a verified persistent contract.
- Authentication now checks Supabase Auth assurance level after password sign-in and challenges for a verified TOTP factor when AAL2 is required. Existing sessions entering the auth page also undergo this check.
- Shared navigation performs a fail-closed assurance check before rendering the signed-in shell. Server-side AAL enforcement across every API/RLS policy and complete device inventory are still not available/verified.
- Business landing-page links now correctly route to all ten intended sections. The workspace already supports service-profile editing; dedicated issued invoices and further workflow completion remain.
- Static syntax checks passed for auth.js, shared/navigation.js and account-page.js. Browser runtime, Supabase live verification, CI and end-to-end MFA testing remain pending.
- Changes remain on the development branch only; no live Supabase mutation, PR merge or production deployment.

- Authentication follow-up: implemented the password recovery completion screen. Supabase PASSWORD_RECOVERY now opens a new-password/confirmation form; successful update passes through the MFA assurance check. Static JavaScript syntax check passed; live email recovery flow remains unverified.


## Account Settings, Security & Authentication completion — 2026-12-30
- Account Settings now persists appearance and accessibility choices through `user_account_preferences`: NEXTGEN Sky Blue/system color mode, high contrast, reduced motion and large text. Preferences are loaded before the shared navigation renders and applied across User Panel pages. If the migration is not present, the UI clearly disables those controls while keeping existing profile and notification settings available.
- Security now lists the signed-in user's active Auth sessions using `get_my_auth_sessions()`. The RPC returns only the caller's session metadata (device/browser, IP, AAL, last activity, current-session flag), never refresh tokens. Revoke-other-sessions remains available; the UI warns that already-issued access tokens may remain valid until expiry.
- The migration adds a self-only session inventory RPC and an opt-in MFA/AAL2 restrictive RLS policy. A verified MFA factor requires AAL2 on RLS-enabled public tables; accounts without a verified factor retain their existing flow. The function is in the non-exposed private schema, and only the public self-session RPC is executable by authenticated users.
- Authentication now routes signup verification and existing sessions through the assurance check, verifies the user with Auth on account routes, handles signed-out/token-refreshed state, and guards password recovery so the recovery screen is not intentionally skipped by the ordinary signed-in redirect.
- Migration: `supabase/migrations/20261230190000_account_preferences_mfa_session_security.sql` — committed to the development branch only; not applied to live Supabase.
- Static checks: JavaScript syntax passed for auth.js, shared/navigation.js and account-page.js; Settings/Security HTML duplicate-ID checks passed. Browser runtime, migration application, email recovery callback and TOTP/AAL2 end-to-end tests remain pending.
- These three modules are 100% implementation-complete in branch code, not yet runtime-verified or production-ready. No live Supabase changes, merge or deployment.


## Privacy, Business & Community implementation update — 2026-12-30
- Privacy export now includes account status request records. Existing branch code includes field-level visibility controls and account deactivation/deletion requests. The live Supabase project does not currently expose `user_profile_privacy`; its migration is not applied.
- Business Products now support add/edit/archive/restore, Customers support add/edit, and Reports support date/status filtering and CSV export generated locally in the browser. All use existing verified workspace tables and RLS policies.
- Community now supports paginated feed loading, searchable/type-filtered Discover Posts, own-post editing, post reports with verified reason/detail limits and duplicate checks, and comment length validation. Groups remain unavailable because verified group/membership tables are absent.
- Static JavaScript syntax checks passed for `account-page.js`, Business `workspace.js`, and Community `workspace.js`. Browser runtime tests, CI and Owner-led walkthrough remain pending.
- No live database changes, PR merge or deployment. Subscription & Payment remains deferred and excluded from active scope.


## Privacy, Business & Community follow-up — 2026-12-30
- Privacy: added persisted default audience for new posts (Public/Friends/Only Me) in Privacy settings and wired it into the Home Feed composer. This depends on the branch-only profile-completion migration. Friends-list visibility enforcement remains.
- Business: Reports now have server-side 50-row pagination, exact matching count, previous/next navigation and current-page CSV export. Dedicated issued invoices and stock-adjustment history still need an approved backend contract.
- Community: added a branch-only Community Groups migration with owner/member RLS and UI for group discovery, creation, public joining, private join requests, leaving, owner approvals/removal and group posts.
- Added static E2E coverage for these additions. Live migration, browser runtime verification and Owner-led walkthrough are still pending.
- No live Supabase changes, PR merge or production deployment.


## First three modules follow-up — 2026-12-30
- Privacy: added a default audience selector for new posts and a Friends list visibility selector. Member profiles expose a Friends tab only when permitted; the friends-list RPC filters by profile visibility and active blocks. Corrected the profile migration's table creation order and added Playwright regression assertions.
- Business: no new backend schema was added. Existing inventory quantity updates still lack an immutable stock movement ledger, and invoice previews are not persisted/issued invoices. This remains the explicit blocker to 100% implementation.
- Community: group creation/discovery/join requests/member approvals/leaving/group posts are implemented in the development branch. Migration and pgTAP RLS tests are present but not applied/executed against Supabase.
- Latest branch E2E workflow run #412 is pending/in progress; runtime/database verification remains separate. No Live Supabase changes, PR merge or production deployment.


## Remaining User Panel module implementation — 2026-12-30
- Activity: added category filters, exact-count pagination, related-page destinations, refresh and user-owned activity-entry removal. Added branch migration `20261230240000_activity_own_history_delete.sql`; private audit_logs are unaffected.
- Business: added permanent sales invoice records and invoice line snapshots; authorized invoice issue RPC; stock adjustment RPC with reason; immutable inventory movement records and history view. Migration `20261230210000_business_invoices_inventory_ledger.sql` remains unapplied.
- Designer: added save/open/delete for design_projects, private asset bucket/table upload/list/remove, device-only export and local export metadata history, plus 48-hour project/asset cleanup scheduled by pg_cron. Migration `20261230220000_design_projects_48h_retention.sql` remains unapplied.
- Education: added track metadata/filtering, personal practice-test builder, private answer-key storage, database-scored attempts/results and dedicated Education AI Edge Function source with review/save flow. Migration `20261230230000_education_tracks_practice_assessments.sql` remains unapplied. Edge Function deployment requires the `OPENAI_API_KEY` secret and explicit approval.
- All 18 active modules are marked 100% for scoped implementation in the development branch. This does not mean migrations have been applied, functions deployed, CI passed, runtime verified or production-ready.
- No Live Supabase changes, PR merge or production deployment were performed.


## Final implementation pass — 2026-12-30
- Designer editor now supports add/delete text and rectangle elements, position/style editing, undo/redo, project persistence, temporary asset management and local export history. Starter-template selection now persists into the editor.
- Education practice attempts now have a database-authoritative expiry timestamp, one active attempt per test, session-only answer autosave/recovery, unanswered-option handling and server-side scoring. Answer keys remain inaccessible to the client.
- User Panel CI workflow now checks JavaScript syntax for the updated account, Business, Designer, Education, Community and member-profile scripts. Playwright includes migration boundary checks and feature coverage.
- All changes remain isolated to the development branch. No Supabase migrations were applied, no Edge Function deployed, no PR merged and no production deployment.


## Activity completion hardening — 2026-12-30
- Activity history uses an exact 25-row inclusive range, stable timestamp/ID ordering, exact-count page boundaries, and automatically recovers to the last valid page if records are removed between page loads.
- Added readable labels for known account/profile/settings/security events, retained category filtering and related-page links, and kept refresh on the current page.
- Own-history removal is constrained by both the row ID and authenticated user ID. The branch-only RLS migration grants DELETE only through an owner-scoped policy; private audit_logs are explicitly unaffected.
- Added regression assertions for pagination boundaries, event labels, owner-scoped deletion and the RLS migration policy.
- Code implementation: 100%. This does not mean the Activity migration has been applied to Live Supabase or that authenticated browser/production behavior has been verified.
