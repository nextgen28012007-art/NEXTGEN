# NEXTGEN User Panel — Progress & Completion Matrix
Updated: 2026-12-30

## Active-scope progress snapshot
- Active modules: 18 (Subscription & Payment excluded/deferred).
- Current equal-weight implementation average: 100% (18 of 18 active modules have their scoped implementation in the development branch).
- This is code implementation progress only; it does not imply runtime-tested or production-ready status.
Branch: `build/new-user-panel-from-architecture`
Base commit reviewed: `5e4dd63e423208dbb1223fcf1c0149e7c843c402`

## Measurement rules
- Percentages are **implementation estimates**, not test pass rates or production-readiness scores.
- A page is not 100% merely because its route or UI exists. The percentage considers the approved user-facing actions, data flow, permission/privacy behavior, states, and known backend dependencies.
- No feature is marked 100% while approved implementation actions remain missing. Runtime tests, migration application and production readiness are tracked separately.
- Tests/CI were not run during the build-first phase, as requested. These percentages must be revisited after feature implementation and owner-led one-by-one testing.
- Items explicitly excluded or deferred by the Owner are not counted as unfinished User Panel work.

## Progress by area

| Area | Implemented | Remaining | Current implementation |
|---|---:|---:|---|
| Shared User Panel navigation | 100% implementation | 0% implementation | New shared navigation module is now loaded by all 25 signed-in HTML routes. It renders the NEXTGEN brand, global search, Messages, Notifications with unread badge, Account menu, Sign out, and Home/Profile/Friends/Features/More primary navigation. Active route, keyboard dismissal, outside-click dismissal, focus visibility and mobile layout are implemented. Runtime verification is still pending. |
| Home feed | 100% implementation | 0% implementation | Added image-only or text+image publishing, JPG/PNG/WebP validation (1 MiB), local preview, authenticated private-bucket upload, signed display URLs, upload cleanup on failed post insert, and one-report-per-post reporting with reason/details validation. Existing text composer, audience selection, draft recovery, pagination, realtime refresh, reactions, comments, edit/delete and sharing remain. Migration contracts for private home-feed media and reports already exist in this branch. Runtime verification remains pending. |
| My Profile | 100% implementation | 0% implementation | Added private profile-media migration with owner-scoped upload/delete and visibility-aware signed reads; avatar and cover upload/preview; per-field visibility for profile, bio, avatar, cover, posts and photos; public member profile RPC; Posts and Photos tabs with profile-visibility enforcement. Migration is committed to this development branch but NOT applied to Supabase. Runtime verification remains pending. |
| Friends | 100% implementation | 0% implementation | Completed paginated People search through the new search_social_users_page RPC, in addition to paginated friend/request/follower/following/blocked lists; all seven tabs, add/accept/decline/cancel/remove, follow/unfollow, message, block/unblock, counts, realtime refresh and empty/loading/error/retry states are implemented. Runtime verification and the new backend migration are pending. |
| Messaging | 100% implementation | 0% implementation | Added searchable inbox, new-conversation member search, open/create conversation, unread counts/read markers, realtime updates, cursor-based older-message loading, send retry by preserving unsent text, message reporting, and block action. Added backend migration for private report records, paginated Friends search, block-aware conversation creation, message read/send enforcement. Runtime verification and migration application are pending. |
| Notifications | 100% implementation | 0% implementation | Added category filters, target-aware destinations for friend requests/profiles/posts/conversations, missing/deleted-target messaging, per-item and bulk read actions, stable pagination, realtime list refresh, and a shared header unread badge that stays synchronized in realtime. Requires the new notification destination migration to be applied; runtime verification remains pending. |
| Global Search | 100% implementation | 0% implementation | Added People, Posts and Features scopes; paginated People RPC and paginated RLS-governed public post search; feature directory discovery; people actions for friend request/follow/message; safe text rendering, search validation, loading/empty/error states and load-more behavior. Depends on the Friends search migration already committed in this branch; runtime verification remains pending. |
| Features directory | 100% implementation | 0% implementation | Added searchable and categorized Education, Business, Design and Community workspace directory; explicit availability/access labels and limitations; dedicated workspace destinations; responsive cards and empty/loading/error states. Runtime verification remains pending. |
| More menu | 100% implementation | 0% implementation | Reorganized into Account & Connections, Discover, and Account & Preferences groups; links audited to existing User Panel routes; removed Dashboard and Subscription Management from the general More menu; responsive cards and keyboard focus states added. Runtime verification remains pending. |
| Account Settings | 100% implementation | 0% implementation | Profile/language/notification settings, confirmed email-change request, persisted NEXTGEN Sky Blue/system appearance, high contrast, reduced motion and large text are implemented. The new preferences table migration is committed on this branch; it has not been applied to live Supabase. Runtime verification remains pending. |
| Security | 100% implementation | 0% implementation | TOTP enrollment/management, own-session inventory through a narrowly scoped Auth sessions RPC, revoke-other-sessions, fail-closed session/AAL checks, and opt-in AAL2 enforcement across RLS-enabled public tables, Storage objects, and exposed SECURITY DEFINER RPC entry points are implemented in code/migration. Migration application and end-to-end verification remain pending. |
| Privacy | 100% implementation | 0% implementation | Branch code now includes per-field profile visibility, default audience for new posts, friends-list visibility with a privacy-aware member-profile RPC, local JSON export, and account status request submit/history/cancel. The profile migration's table-creation order was corrected. Migration application and live RLS/runtime verification remain separate release gates. |
| Activity | 100% implementation | 0% implementation | Own account activity now supports category filters, exact-count pagination, related-page navigation, refresh and removal of the user's own visible activity entries. Private security audit logs remain separate and non-deletable. Requires the branch-only delete policy migration and runtime verification. |

| Business workspace | 100% implementation | 0% implementation | Added permanent sales-invoice snapshots/line items and a manager-authorized invoice-issue RPC, plus stock-adjustment RPC, immutable inventory movement ledger, reason capture and history UI. Migration `20261230210000_business_invoices_inventory_ledger.sql` is branch-only and must be applied and verified before runtime use. |
| Community | 100% implementation | 0% implementation | Feed, Topics & Q&A, searchable/type-filtered Discover Posts, paginated loading, own-post edit/delete, comments, reactions, post reporting, group discovery/creation, public joining, private join requests, leaving, owner approval/removal and group posts are implemented in branch code with a new RLS migration and pgTAP test. Applying the migration and runtime/RLS verification remain pending. |
| Education | 100% implementation | 0% implementation | Added track taxonomy and track-filtered class resources, private personal practice-test builder, question authoring, answer-key isolation, database-scored attempts/results, and a dedicated Education AI question-generator Edge Function with review/save UI. Migration and function source are branch-only; deployment requires the `OPENAI_API_KEY` secret and owner-approved function deployment. No general AI chat reuse. |
| Designer | 100% implementation | 0% implementation | Added persistent private design projects, open/save/delete, private project asset upload/list/removal, local-device SVG export, device-local export metadata history, and a 48-hour expiry timestamp with scheduled cleanup for project records and linked assets. Migration `20261230220000_design_projects_48h_retention.sql` is branch-only; cron/storage runtime behavior must be verified after application. |
| Authentication | 100% | 0% | Email/password sign-in, 8-digit signup OTP, resend, password recovery completion, TOTP step-up, server-verified user/session checks, AAL checks and signed-in session-state handling are implemented. Browser email-link/MFA/session lifecycle verification remains pending. |

## Explicitly excluded or deferred — not counted as incomplete
- Admin Panel and all Admin/Owner/Super Admin/Moderator interfaces and routes: deferred and separate from the User Panel.
- Developer and Tools modules: removed from the approved scope.
- General AI & Smart Messaging: disabled for this release.
- Education AI tutoring, lesson explanation, solving mathematics or explaining exam answers: excluded. Education AI is restricted to question generation and practice-test/exam creation/administration, with session-only context.
- Community voice/video: deferred.
- Owner Panel Android APK: separate and deferred.
- Subscription & Payment: deferred by the Owner and excluded from active User Panel scope and progress totals.

## Hard blockers requiring backend capability or Owner authorization
1. Education track taxonomy, question-generation endpoint and assessment/test definition schema.
2. Community group migration `20261230200000_community_groups.sql` is committed but must be reviewed/applied before Groups work at runtime.
3. Designer 48-hour automatic deletion job covering project records, related assets and caches.
4. Dedicated business invoice header/line-item schema, authorized issue workflow, and stock-adjustment ledger/history; requires a reviewed migration.
6. Full MFA/session management requires supported Supabase Auth flows and careful verification; no database or auth configuration changes have been made.\n7. Profile completion migration `20261230120000_profile_completion.sql` must be reviewed and explicitly applied to the intended Supabase environment before profile media/privacy features can work at runtime.

## Release status
- Branch remains isolated: `build/new-user-panel-from-architecture`.
- PR #45 remains unmerged.
- No production deployment.
- No Supabase schema/settings changes. Profile migration file exists in the development branch only and has not been applied.
- No legacy/old code intentionally modified.
- No Admin/Owner work added.
- New Playwright regression coverage was added for Activity, Business invoices/stock ledger, Designer retention/assets and Education tracks/practice/AI endpoint. Latest GitHub Actions result must be checked; do not claim a pass until completed.

## Next implementation order
1. Privacy branch implementation is complete; review/apply its migration and verify privacy/RLS behavior.
2. Finish Business by creating a reviewed migration for persisted invoices/issue workflow and stock-adjustment history.
3. Community branch implementation is complete; review/apply its groups migration and verify RLS/browser workflows.
4. Continue Activity, Education and Designer within their verified backend capabilities.
5. Test each flow with the Owner one by one after feature implementation.


## Latest implementation update — 2026-12-30
- Added `user-panel/shared/navigation.js` and `user-panel/shared/navigation.css`.
- Attached the shared navigation module to all 25 signed-in HTML routes; the authentication page remains intentionally outside the signed-in shell.
- Centralized header actions so legacy per-page event handlers cannot double-toggle the account menu or duplicate global search/sign-out actions.
- Improved Home Feed composer and feed behavior in `user-panel/app.js`: session draft recovery, character counter, duplicate-submit guard, stable two-column cursor pagination, retry state, comment validation, share API/clipboard fallback, owner-only edit/delete, and realtime post refresh.
- Added a live character counter to the Home composer.
- No tests/CI run yet, by the agreed build-first workflow. The owner should verify Navigation first, then Home Feed one flow at a time.
- Navigation is 100% implementation-complete on code inspection, but not yet runtime-verified. Home Feed is 100% implementation-complete in code; image upload/preview and reporting have been added against the existing branch migration contracts. Runtime verification is still pending.


## Profile & Friends implementation update — 2026-12-30
- Profile editor reads/writes only the currently used profile fields (`display_name`, `username`, `bio`, `preferred_language`) so it does not depend on unapplied schema migrations. Added field validation, live identity preview, bio counter, save/reset states and recoverable error handling.
- Public member profile now supports the available relationship transitions: send/accept/decline/cancel friend request, remove friend, follow/unfollow, message, and block. It continues to use the privacy-aware `search_social_users` RPC for public identity lookup.
- Friends page now includes authoritative social counts, request count, all seven relationship tabs, retry/empty/loading states, responsive horizontal tabs, realtime refresh, and the available actions for each relationship.
- No database migrations or live Supabase settings were changed. No tests/CI or browser runtime verification were run in this build-first phase.
- Remaining profile work is limited to avatar/cover upload, dedicated public profile tabs and field-level privacy controls, which require verified storage and visibility contracts. Friends still needs pagination beyond the existing 50-row RPC window and owner-led runtime verification.
- Updated implementation estimates: Profile 80%, Friends 95%. These are implementation estimates, not test pass rates.


## Profile completion update — 2026-12-30
- Added migration `supabase/migrations/20261230120000_profile_completion.sql` for a private 5 MiB profile-media bucket, owner-scoped upload/delete, visibility-aware signed reads, per-field privacy preferences, public member profile lookup, and restrictive visibility enforcement for profile posts/photos.
- My Profile now includes avatar and cover uploads, signed media previews, Posts and Photos tabs, and visibility controls for profile, bio, avatar, cover, posts and photos.
- Public member profile now uses `get_member_profile` and renders only fields allowed by profile privacy, with Posts/Photos tabs and signed media.
- The migration is committed to the development branch only. It has NOT been applied to live Supabase. No merge or production deployment.
- Runtime/browser tests and CI have not been run. Therefore 100% refers to code implementation only; the feature still needs migration approval/application and owner-led runtime verification.


## Home Feed completion update — 2026-12-30
- New User Panel `user-panel/index.html` now exposes an image picker and local preview alongside the text composer. Image-only posts are supported.
- `user-panel/app.js` validates JPG/PNG/WebP up to 1 MiB, uploads to the private `home-feed` bucket under the signed-in user's folder, stores `image_path`, cleans up uploaded files if the post insert fails, and renders images using short-lived signed URLs.
- Non-owner posts now expose Report. Reports accept only the supported reason values and up to 1,000 characters of optional detail; duplicate reports are handled.
- Existing report backend contract is in `supabase/migrations/20261229130000_home_feed_feedback_and_reports.sql`; private media access is in `supabase/migrations/20261228190000_social_platform_completion.sql`. Neither migration has been applied to live Supabase by this work.
- Code implementation is marked 100%; browser/runtime verification and CI remain pending. No merge or production deployment.


## Messaging & Friends completion update — 2026-12-30
- Friends: added paginated directory search via `search_social_users_page`; existing relationship tabs and request lists retain offset pagination. Fixed friend-request creation to rely on the database default status and only submit columns granted to authenticated users.
- Messaging: replaced the partial inbox/thread UI with searchable conversations, member search and new conversation creation, unread counters/read markers, realtime message refresh, older-message pagination, preserved failed message text for retry, message reporting, and a conversation block action.
- Added `supabase/migrations/20261230150000_messaging_friends_completion.sql` for paginated People search, private message reports, block-aware conversation creation, and block-aware message read/send policies.
- Migration is committed to the development branch only. It has NOT been applied to Supabase. No tests/CI or browser runtime verification were run during this build-first implementation phase. No merge or production deployment.
- Messaging and Friends are marked 100% for code implementation; runtime verification remains pending.


## Notifications, Global Search & Features Directory completion update — 2026-12-30
- Notifications now supports category filtering, target-aware links for friend requests/profiles/posts/conversations, deleted or unavailable target messaging, mark-one/mark-all, pagination and realtime refresh. The shared navigation unread badge now refreshes in realtime.
- Added migration `20261230170000_notification_destinations.sql` to add notification target metadata and populate it from social, post and direct-message event triggers. This migration is committed to the development branch only and has NOT been applied to Supabase.
- Global Search now searches People, Posts and Features. People results use the paginated `search_social_users_page` RPC; public posts use paginated queries subject to existing RLS. Result actions include friend request, accept request, follow/unfollow and message.
- Features Directory now has category filters, text search, explicit availability/limitations for Education, Design, Business and Community, and dedicated workspace links.
- Code implementation estimates are 100% for these three modules. No browser/runtime tests or CI were run during the build-first phase. No merge or production deployment.


## More, Account Settings & Security implementation update — 2026-12-30
- More menu now groups account/connections, discovery, and account/preferences links. The general More menu intentionally excludes Dashboard and Subscription Management per the Owner's menu decision. Links stay within the ordinary User Panel; no Admin/Owner/staff routes were introduced.
- Account Settings now loads the signed-in email context, validates display name/username, updates the existing profile and notification-preference records, tracks unsaved changes, supports Cancel/reset, and shows pending/success/failure states. Appearance/accessibility preferences and confirmed email-change workflow are not included because no approved backend contract was verified.
- Security now supports Supabase Auth TOTP enrollment (QR/manual key), challenge/verification, listing/removing verified factors with code confirmation, password-recovery requests, current sign-in summary, and signing out other sessions while preserving the current session. A full device inventory is not exposed through the browser client; complete MFA enforcement across every sign-in/API/RLS path remains to be verified.
- JavaScript syntax checks passed for the updated account page and More menu scripts; HTML IDs checked for duplicates. Browser runtime tests, MFA end-to-end verification and live Supabase validation remain pending. No migration or live Supabase changes were made; no merge or production deployment.


## Account, Security, Authentication & Business update — 2026-12-30
- Account Settings: added a confirmed email-change request using Supabase Auth. The address is not treated as changed until confirmation is completed. Appearance/accessibility preferences remain pending an approved persistent settings contract.
- Authentication: added a TOTP challenge form after password sign-in when Supabase reports AAL2 is required; verifies the resulting assurance level before redirect. Existing sessions arriving at the sign-in page also pass the assurance check. The authenticator accepts the provider's current 6–8 digit input format; this does not guarantee an 8-digit TOTP configuration.
- Security: shared signed-in navigation checks the session assurance level and fails closed if the assurance check itself cannot be completed. Server-side AAL enforcement across every API/RLS policy and a full device inventory remain open.
- Business: corrected all ten malformed section links so each card opens its intended workspace section. Existing service-profile editing is present in the workspace implementation; issued invoices and other deeper workflows remain incomplete.
- JavaScript syntax checks passed for auth.js, shared/navigation.js (after resolving the module URL for static parsing), and account-page.js. Static HTML/link checks passed for the changed forms and Business section links. Browser runtime, Supabase live verification, CI and end-to-end MFA tests have not been run.
- All changes are on the development branch only. No live Supabase changes, merge or production deployment.

- Authentication follow-up: added the password-reset completion form and handles Supabase's PASSWORD_RECOVERY event; users can set and confirm a new password before returning through the assurance check. Static syntax validation passed; the email-link flow still needs runtime verification.


## Account Settings, Security & Authentication completion update — 2026-12-30
- Account Settings: added persistent account appearance preferences (NEXTGEN Sky Blue/system mode, high contrast, reduced motion, large text) using the new owner-only `user_account_preferences` table contract. Existing profile, notification and confirmed email-change flows remain.
- Security: added a self-only active Auth session inventory RPC that returns device/browser metadata, last activity, AAL, IP and current-session marker without exposing tokens. The existing revoke-other-sessions action remains. Added opt-in MFA/AAL2 restrictive policies for every RLS-enabled public table and Storage objects, plus explicit AAL checks in the public RPC wrappers and branch-only SECURITY DEFINER profile/search/conversation RPCs. Users without a verified factor retain existing sign-in behavior, while users with a verified factor need AAL2.
- Authentication: sign-up OTP success and existing sessions now pass through the MFA assurance check; recovery callback mode is tracked so the normal existing-session redirect does not intentionally skip the password-update screen. Signed-in account routes verify the user with Auth and check AAL before loading account actions. Shared navigation fails closed while assurance is checked and loads saved appearance preferences before rendering.
- Added migration `20261230190000_account_preferences_mfa_session_security.sql`. It is committed to this development branch only and has NOT been applied to live Supabase.
- Static JavaScript syntax checks passed for `auth.js`, `shared/navigation.js`, and `account-page.js`. Static HTML duplicate-ID checks passed for Settings and Security. No browser runtime, live migration, Auth email-link, or MFA end-to-end tests have been run.
- Account Settings, Security and Authentication are 100% implementation-complete in branch code; this does not mean migration-applied, runtime-tested or production-ready. No merge or deployment.


## Privacy implementation update — 2026-12-30
- Added owner-facing visibility controls for profile, bio, avatar, cover, posts and photos using the existing `user_profile_privacy` migration contract.
- Controls detect an unavailable schema and remain disabled with a clear explanation rather than pretending preferences were saved.
- Implemented a local JSON export of the signed-in user's available profile, notification, privacy and activity records. Export is generated in the browser and is not uploaded.
- Implemented account deactivation/deletion request submission, status history and cancellation against the existing owner-scoped `user_account_requests` table; the live table and its RLS policies were read-only verified.
- Static JavaScript syntax check passed after both updates. Browser runtime verification, profile-completion migration approval/application and end-to-end privacy enforcement remain pending.


## Privacy, Business & Community implementation update — 2026-12-30
- Privacy: account-data export now includes the signed-in user's account status requests. Profile visibility controls, export and account deactivation/deletion request workflow are implemented in branch code. The live schema still lacks `user_profile_privacy`; no live migration was applied.
- Business: Products now support add/edit/archive/restore, Customers support add/edit, and Reports support date/status filters plus browser-local CSV export. These changes use existing verified tables and their workspace-scoped RLS policies.
- Community: added 25-row pagination, searchable/type-filtered Discover Posts, own-post editing, report submission with the verified reason/detail constraints, duplicate-report checks, and comment/post length validation. The existing Groups unavailable state remains because no group/membership tables exist.
- Static JavaScript syntax checks passed for the updated Privacy, Business and Community scripts. Browser runtime tests and CI have not been run.
- Subscription & Payment is excluded/deferred by the Owner and is not included in the active module count or average. No live Supabase schema changes, PR merge or production deployment.


## Privacy, Business & Community follow-up — 2026-12-30
- Privacy: added a saved default audience preference for new Home Feed posts (Public/Friends/Only Me), exposed it in Privacy settings, and load it into the composer. The column is part of the existing branch-only profile-completion migration. Friends-list visibility enforcement and runtime verification remain.
- Business: Reports now use server-side 50-row pagination with exact matching-row count, previous/next navigation and current-page CSV export. Issued invoices and stock-adjustment history remain blocked on a reviewed, permission-safe backend contract; no schema was guessed or applied.
- Community: added branch migration `20261230200000_community_groups.sql` for group, membership-request and group-post tables with owner/member RLS; added group discovery, create, public join/private request, leave, owner approval/removal and group posts UI. The migration is not applied to Supabase. Group workflow runtime testing remains.
- Added E2E static coverage for the new privacy default, Business report pagination and Community group contracts. Workflow result must be checked separately before claiming test success.
- No Live Supabase changes, PR merge or production deployment.


## First three modules follow-up — 2026-12-30
- Privacy branch implementation is now 100%: default post audience is rendered and saved; friends-list visibility is stored and enforced through the privacy-aware member-profile RPC. The profile-completion migration was corrected so the privacy table is created before its column alteration. It remains unapplied to Supabase.
- Community branch implementation is now 100%: Groups UI and group membership/post workflows are wired to the new branch-only migration, with a pgTAP RLS test file. The migration remains unapplied; runtime and database-policy verification are pending.
- Business remains 90%: issued/persisted invoices and stock-adjustment history require a new migration and transactional backend workflow. No safe migration file was created because the required Supabase CLI migration generator is not available in this workspace; no live database changes were made.
- Latest privacy regression test was added to the Playwright E2E suite. Workflow run #412 is pending/in progress; its final result must be checked before claiming success.
- These are implementation percentages, not live-production readiness. PR #45 remains Draft/unmerged; no production deployment.


## Remaining module implementation completion — 2026-12-30
- Activity now has account-event category filtering, exact-count pagination, related-page navigation, refresh and per-entry removal of the user's own visible activity rows. Private audit_logs remain untouched.
- Business now has a branch-only invoice/line-item schema, manager-only transactional invoice issue RPC, inventory adjustment RPC, immutable stock movement ledger and history UI.
- Designer now saves/opens/deletes private design projects, adds/edits/deletes text and rectangle elements with undo/redo, manages temporary assets, exports files directly to the device, keeps only device-local export metadata, and schedules project/asset cleanup no later than 48 hours after last activity via pg_cron.
- Education now has track metadata/filtering, personal practice-test creation, question authoring, private answer keys, server-side scoring and results. A separate Education AI Edge Function source and review/save UI are committed; deployment requires OPENAI_API_KEY and explicit authorization.
- All 18 active modules are now marked 100% for scoped code implementation only. This is not a claim of database migration application, CI pass, runtime validation or production readiness.
- Added branch-only migrations: `20261230210000_business_invoices_inventory_ledger.sql`, `20261230220000_design_projects_48h_retention.sql`, `20261230230000_education_tracks_practice_assessments.sql`, `20261230240000_activity_own_history_delete.sql`. None were applied to Live Supabase. CI now runs JavaScript syntax checks and migration boundary regression assertions.
