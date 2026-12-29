# NEXTGEN Final Integration Matrix

**Last reviewed:** 2026-12-29  
**Purpose:** one source of truth for what is specified, implemented, tested, blocked or awaiting approval.  
**Release rule:** do not mark a workflow complete because a route exists or a PR is open.

## 1. Architecture deliverables

| Deliverable | Result | Evidence / boundary |
|---|---|---|
| Architecture documentation | DONE as specification | docs/ARCHITECTURE.md defines system layers, trust boundaries, authenticated request flow, approved product boundaries, source-of-truth rules, security principles and completion definition. |
| Architecture decision records | DONE | docs/ARCHITECTURE_DECISIONS.md records the accepted scope, navigation, content, Education AI, Messaging AI, Design retention, payment and release decisions. |
| Page-by-page blueprint | DONE as specification | docs/PAGE_BY_PAGE_BLUEPRINT.md inventories current routes and staged Education routes, with current-vs-target boundaries. It does not claim every workflow is implemented. |
| Button-by-button navigation | DONE as source map | docs/BUTTON_NAVIGATION_MAP.md maps visible controls and known dynamic actions to expected behavior. Dynamic browser-generated controls still require runtime E2E verification. |
| Database verification | DONE as read-only snapshot | docs/DATABASE_API_SECURITY_VERIFICATION.md records the live 39 public + 8 private table inventory, RLS, grants, migrations, functions, Storage and Advisor results. |
| API contract | DONE as current contract | backend/API_CONTRACT.md documents Supabase Auth, Data API, RPC and Edge Function behavior; the obsolete Laravel/MySQL /api/v1 proposal is removed. |
| Security verification | PARTIAL — release gate open | Live database-level checks are recorded. Host, Auth dashboard, provider secrets, real multi-account tests, Storage object tests and independent security review remain unverified. |
| Final system integration | IN PROGRESS | This matrix tracks the remaining module-by-module and production integration tests. |

## 2. Product integration status

| Domain | Existing implementation evidence | Remaining integration gates |
|---|---|---|
| Home feed | Home composer, feed tables, RLS, Realtime migration and private home-feed bucket exist. | Real account E2E for post creation, audience privacy, photo upload, comments/reactions, pagination, realtime dedupe and My Content consistency. |
| Profile | user_profiles and profile pages exist. | Verify display-name/username uniqueness, personal details, own-profile writes, My Content rendering and avatar storage. |
| Friends | Friend request/follow/block tables and RPCs exist. | Two/three-account acceptance/rejection/cancel/unfriend/follow/block/unblock, block cleanup/cooldown and privacy tests. |
| Messaging | Direct conversation/message/read tables and RPCs exist; main page supports one-to-one text. | Multi-account Realtime, duplicate prevention, ordering, pagination, unread state, session refresh, block handling and deletion/unsend policy. AI & Smart Messaging remains disabled. |
| NEXTGEN AI | Cloud conversation/message persistence and active nextgen-ai-chat v11 exist. | Verify provider secrets and real authenticated response, fallback policy, per-user limits, timeout/retry and duplicate assistant-response prevention. |
| Business | Workspace/catalog/customer/order tables, scoped RLS and guarded transactional RPCs exist. | Browser workflows with separate accounts, cross-tenant isolation, membership revocation, concurrent stock contention and invoice/report checks. |
| Education | Education class catalogue, enrollments, lesson progress, quiz attempts and official channel migration exist. | Full six education types, verified official video catalogue, Education AI scope, course/assignment/exam/result/certificate/teacher/institution workflows and role-specific tests. Dedicated route PR #42 is not merged. |
| Design | design_projects table and editor UI exist. | Verify save/open/update/delete, cloud persistence, export fidelity, mobile usability and 48-hour inactivity purge. Exported files must download directly to device, never to Supabase. |
| Community | Community tables and UI exist in main. | Confirm whether the separately requested disable decision/PR #41 is to be merged; do not claim the disable is live while PR remains open. Preserve data unless an approved migration says otherwise. |
| User Panel | Auth, profile, security, privacy, notification, workspace, activity, data and subscription pages exist. | Real signup/recovery/OTP delivery, TOTP enrollment, session revocation, notification producers, data export completeness and account deletion lifecycle. No Admin/Owner UI is allowed. |
| Payments | Plan catalogue, payment requests, guarded submit/review RPCs and manual subscription lifecycle exist. | Real TrxID workflow, receiver instructions, duplicate/rate tests, Owner review workflow and lifecycle tests. No automatic gateway settlement is connected. |
| More / Features navigation | Current main has More and Features pages. | Existing main still contains Dashboard/Subscription Management in More and Tools/Developer in Features; these conflict with approved scope and require a separately reviewed UI correction. No Admin/Owner destination may be added. |

**Additional Auth architecture mismatch:** Email OTP is required to remain 8 digits. The Owner-requested TOTP target is also 8 digits, but the current E2E assertion expects a 6-digit TOTP. Verify Supabase Auth support and reconcile implementation/tests; do not claim this requirement is met until confirmed.

## 3. Live database and security gates

- 39/39 public tables and 8/8 private tables have RLS enabled.
- 94 public policies exist; private tables remain unexposed and without browser grants.
- Security Advisor: leaked-password protection warning; 9 informational no-policy findings (8 private internal tables and public.user_block_cooldowns).
- Performance Advisor: 3 unindexed foreign keys and 33 unused-index informational findings.
- One private Storage bucket home-feed exists. Friends UI references profile-media, which is not in the live bucket inventory.
- nextgen-ai-chat is ACTIVE version 11 with JWT verification. Deployed behavior currently uses OpenAI primary and automatic Gemini fallback.
- Public SECURITY DEFINER trigger functions have empty search_path and postgres-only ACL in the inspected catalog; private definer functions still require ongoing source/grant review.
- Actual deployed Cloudflare headers/WAF, Auth URL allow-list/SMTP, provider secrets, branch protection, backup restore and penetration test remain unverified.

## 4. PR and deployment boundaries

- Admin UI removal is prepared in PR #44 on branch chore/defer-admin-panel. It removes 11 Admin UI pages/scripts/styles and keeps admin/config.js only because ordinary pages still import the shared public Supabase browser configuration.
- PR #44 is not merged. Therefore main and Production are unchanged by that Admin removal.
- This branch adds architecture documentation on top of the Admin-deferral branch. It does not alter Supabase data, Auth settings, Cloudflare, Workers, Storage or Production.
- Do not merge or deploy without explicit Owner approval.
- Other staged work (including Education route rebuild and Community availability changes) remains separate and must be reviewed independently.

## 5. Release blockers — ordered

**Current CI finding (2026-12-29):** the latest Browser E2E run reported 36 passed, 4 failed and 1 skipped. The four failures were stale tests that still expected the deferred Admin community-moderation, Owner dashboard and Role Management pages to exist (three authenticated checks plus one public-route check). The User Panel branch removes those pages by design. The E2E tests have now been corrected on this branch to verify the deferred routes remain unavailable; the corrected suite must run and pass before this item is considered verified.

1. Keep PR #44 open pending the Owner's explicit merge approval; do not merge or deploy it. Verify its Admin UI removals and keep Admin/Owner/Super Admin/Moderator routes out of the User Panel.
2. Correct the More and Features navigation against the approved scope without disturbing unrelated working pages.
3. Resolve the profile-media Storage reference and verify private object policies.
4. Verify Education official catalogue and all required education workflows; review PR #42 and its migration before any live application.
5. Complete real-account Auth, Friends, Messaging, Business, AI, Design, Community and payment E2E suites.
6. Run cross-user, cross-workspace and anonymous authorization tests; review all RPC and SECURITY DEFINER boundaries.
7. Resolve or explicitly accept the leaked-password protection limitation; review the 3 missing FK indexes and 33 unused indexes against query plans.
8. Confirm OpenAI/Gemini secrets and the approved provider fallback policy.
9. Verify Cloudflare response headers/WAF, Supabase Auth redirects/SMTP/OTP limits, GitHub branch protection and backup/restore.
10. Run mobile/accessibility/regression tests and an independent security review.

## 6. Final completion rule

NEXTGEN may be called fully integrated only when every approved active workflow has passing end-to-end evidence, all security gates are resolved or explicitly accepted by the Owner, no critical tests are skipped, all migrations are reconciled, and the production deployment is verified. Documentation completion is not production certification.
