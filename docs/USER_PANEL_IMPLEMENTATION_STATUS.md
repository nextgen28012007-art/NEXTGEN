# NEXTGEN User Panel — Implementation Status
Updated: 2026-12-30
Branch: `build/new-user-panel-from-architecture`

This document tracks code added on the implementation branch. It is not a test report and does not claim that every feature is production-ready.

## Implemented in this work session
- Account destinations: Settings, Security, Privacy, Activity, Subscription Management, Payment Instructions, Help & Support.
- Settings uses the verified `user_profiles` and `user_notification_preferences` tables, validates display name/username, shows signed-in email context, tracks unsaved changes, supports Cancel/reset, and reports pending/success/failure states. Confirmed email-change requests and persistent appearance/accessibility preferences (NEXTGEN Sky Blue/system mode, high contrast, reduced motion, large text) are implemented; the account-preferences migration is committed to this branch but not applied live.
- Security page supports password recovery, Supabase Auth TOTP enrollment (QR/manual setup key), challenge/verification, verified-factor listing/removal with code confirmation, current sign-in summary, active session inventory via a self-only Auth sessions RPC, and signing out other sessions while preserving the current session. The branch migration adds opt-in AAL2 restrictive policies across RLS-enabled public tables and Storage objects, and explicit AAL checks to public RPC wrappers that invoke SECURITY DEFINER implementations; it is not applied to live Supabase yet.
- Privacy page reads/writes only the two verified preferences: profile discoverability and product personalization. It explicitly does not claim to enforce post audience or profile-field visibility.
- Activity page reads the signed-in user's own `account_activity` records.
- Subscription page reads active `payment_plans` and the signed-in user's `user_subscriptions`.
- Dedicated payment-instructions page is present, but checkout is intentionally blocked because no trusted receiver-number configuration was found in the verified public schema. TxID is not treated as payment proof.
- More menu groups account/connections, discovery and account/preferences destinations; Dashboard and Subscription Management are intentionally excluded from the general More menu.
- Business workspace router for Overview, Store Profile, Products, Inventory, Orders, Customers, Invoices, Services, Team & Access, Reports and Settings.
- Business workspace uses verified workspace and business RPCs/tables. Order creation uses the transactional `create_business_order` RPC; status changes use `update_business_order_status`. Team changes call the MFA-gated `manage_business_workspace_member` RPC. Services supports one service profile per workspace with manager-only database policy enforcement. Invoices supports printable order-record previews from existing orders/items/customers; these are clearly labeled as previews, not issued tax invoices.
- Community workspace routes are now present for Feed, Topics & Q&A, Discover, My Activity and Groups. Feed/Topics/Activity support discussions, questions, comments, reactions and own-content deletion using verified community tables. Groups are explicitly unavailable because no group/membership tables were found; Discover currently shares the available public community feed rather than inventing a group directory.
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
- Payment receiver configuration is missing; paid checkout must remain disabled until a trusted receiver source is supplied and verified.
- Account, Security and Authentication implementation is complete in branch code. The account-preferences/session-inventory/AAL2 migration must be reviewed and applied before those database-backed additions can run; browser runtime and MFA end-to-end verification remain outstanding.
- Education track taxonomy is absent from the current class schema; published resources are shown without inventing track classifications.
- Education AI generation and actual assessment/test creation are blocked by missing approved backend capability/schema. Unsupported class-video URLs are now shown as unavailable rather than linked to a placeholder.
- Community groups, memberships, group moderation and discovery are blocked by missing group tables.
- Design project persistence is blocked until the 48-hour automatic cleanup job covers project records and related assets/caches.
- Dedicated business invoice header/line-item tables are absent; the current invoice feature prints order records only and does not create or issue tax invoices.
- Business service profiles are currently read-only in this UI; a safe create/edit workflow needs verified permission and schema details.
- Public member profile is minimal; profile tabs/field-level privacy need a dedicated approved read API before more details can be displayed.
- Search currently covers People and Posts only; other result scopes need approved, privacy-filtered data sources.
- Home feed media upload and a dedicated report flow are not included in this implementation pass.
- Notification destination routing/category filters need further completion.

## Safety and release boundaries
- No Admin, Owner, Super Admin or Moderator panel/routes were added.
- Developer and Tools modules were not reintroduced.
- Legacy/old source files were not intentionally edited; only the new `user-panel` implementation files and this status document were changed.
- No live Supabase schema changes, Cloudflare changes, merge or production deployment were performed. The new account/security migration exists on the development branch only.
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
