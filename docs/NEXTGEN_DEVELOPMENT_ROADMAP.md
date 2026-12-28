# NEXTGEN Development Roadmap

**Status:** Planning document — items below are not automatically implemented by being listed here.  
**Last updated:** 2026-12-28  
**Source of truth:** Supabase PostgreSQL for platform data; GitHub for source and review history.

## Purpose and delivery rules

This roadmap groups the agreed platform improvements into an ordered delivery plan. It is a planning and tracking document, not a production-readiness claim.

- Preserve working pages, navigation, theme, typography and existing user flows unless a change is explicitly approved.
- Inspect the relevant source, migrations, complete CI logs and current backend state before changing a feature.
- Implement in small reviewable pull requests; add regression tests for every changed workflow.
- Keep Supabase as the source of truth. Use browser storage only for temporary UI state, not authoritative account or platform records.
- Never put service-role keys, provider secrets, passwords, OTPs or private credentials in browser code or Git.
- Do not apply live Supabase migrations, change live Auth settings, merge PRs or deploy to production without explicit owner approval.
- A feature is complete only after its UI, backend validation, authorization, persistence, error handling and relevant tests pass. A passing UI test alone does not prove live multi-user or production behavior.

## Current implementation and verification snapshot — 2026-12-28

This section distinguishes branch work from production functionality. All PRs below remain unmerged unless explicitly stated.

| Area | Current state | Evidence / blocker |
|---|---|---|
| Social navigation and page layouts | In progress | PR #31; not merged |
| Home Feed and one-to-one Messaging | Implemented on branch; final verification blocked | PR #32; 24 browser tests passed on an earlier snapshot, but later edits need a fresh complete run. Two-account Realtime/XSS and third-account isolation are not verified. Latest preflight reported all six dedicated test-account secrets missing/empty in Actions. |
| Registration / recovery / Profile | Implemented on branch; UI regression suite passed | PR #33; CI run #52294909289: 34 passed, 1 skipped. The skipped test is two-account Messaging Realtime. Live phone-password configuration and profile media/storage migration remain gated/unverified. |
| Friends and Social Graph | Implemented on branch; static checks passed | PR #35; 3/3 dedicated static Playwright tests passed. Migration is not applied; real two-account friend/follow/block and privacy tests remain outstanding. |
| Security Center / Database diagnostics | Implemented on branch; static checks passed | PR #36; 5/5 dedicated static Playwright tests passed (run #52302360023). This does not execute the SQL migration or verify live Owner/AAL2 browser access. Migration is not applied. |
| Development roadmap | Documented | PR #34; documentation only, not merged. |
| One-to-one calling | Specification only | No calling implementation verified. Group voice/video remain OFF / DEFERRED. |
| Notifications, Story completion, payment verification, Owner APK | Planned / partial existing work | Require separate backend, provider, device and end-to-end verification. |

### Confirmed live database observations from the 2026-12-28 audit
- All 34 public tables and 8 private tables have RLS enabled.
- No direct anon/authenticated table grants were found on the 8 private-schema tables.
- Four public tables have anon table-level grants; RLS remains enabled. Home Feed posts/comments/likes currently allow public read, and posts have no audience field. Treat Home Feed content as public until audience controls are implemented.
- Three authenticated Messaging SECURITY DEFINER RPCs are flagged for manual review; empty search_path and member/auth checks were inspected. Do not blindly revoke them.
- Leaked-password protection is disabled in the current Auth configuration/plan.
- Messaging directory search was found not to honor the existing profile-discoverability preference. A default-deny correction is staged in PR #36 and has not been applied live.

### Latest dedicated CI evidence
- PR #33 browser suite: 34 passed, 1 skipped, 0 failed — [run #52294909289](https://github.com/nextgen28012007-art/NEXTGEN/actions/runs/52294909289).
- PR #35 Friends/Social static suite: 3 passed, 0 failed — [run #52301498317](https://github.com/nextgen28012007-art/NEXTGEN/actions/runs/52301498317).
- PR #36 Security Center static suite: 5 passed, 0 failed — [run #52302360023](https://github.com/nextgen28012007-art/NEXTGEN/actions/runs/52302360023).
- PR #35's general browser workflow also ran the dedicated social suite successfully, but its overall browser job failed at the credential preflight because six Messaging A/B/C test-account secrets were missing/empty in that Actions environment — [run #52301498641](https://github.com/nextgen28012007-art/NEXTGEN/actions/runs/52301498641). This is a test-environment blocker, not a demonstrated Friends feature failure.

### Execution order selected
1. Stabilize the shared base branch and complete the Messaging two-account/third-account tests; resolve the Actions secret scope issue without exposing secret values.
2. Review and validate PR #36 and PR #35 SQL on a disposable non-production Supabase project; add authenticated integration tests before any live application.
3. Resolve PR #33 base/merge conflicts and run the complete regression suite against the combined branch.
4. Complete notifications and the Home Feed audience/privacy model before calling Feed content private or friends-only.
5. Implement one-to-one voice, then video; group voice/video remain disabled until separate Owner approval.
6. Complete Story, profile media backend verification, Friends public profile/privacy behavior, Admin role matrix, payments and Owner APK.
7. Run full mobile/desktop regression and security checks, verify backups/restore and production headers, then request explicit release approval.

**Release gate:** PR merge, live Supabase migrations/settings, and production deployment require explicit Owner approval. Static Playwright tests do not prove live database authorization or multi-account behavior.

## Priority 1 — Security and database foundation

### Work items
- [ ] Review Supabase RLS policies, table grants, RPC execution rights and cross-user / cross-tenant isolation.
- [ ] Review every SECURITY DEFINER function for safe search paths, authorization checks and minimal privileges.
- [ ] Verify Cloudflare WAF / managed rules and carefully scoped rate limits against real application routes.
- [ ] Review authentication, session expiry, logout invalidation, brute-force protection and recovery flows.
- [ ] Review XSS, CSRF, input validation, content sanitization and secure file-upload controls.
- [ ] Verify response security headers on the actual production hostname; build CSP through inventory and report-only testing before enforcement.
- [ ] Review dependency alerts, secret scanning, repository branch protection and required CI checks.
- [ ] Establish database backup, restore rehearsal, audit logging and operational monitoring.
- [ ] Review query plans, indexes and policy performance before changing indexes or policies.

### Acceptance criteria
- Unauthorized users cannot read or mutate another user's private records or another business tenant's data.
- Every privileged action is authorized server-side and recorded in an audit trail.
- Rate limits and security headers are verified on the deployed hostname without breaking existing workflows.
- Backup and restore procedures are documented and a restore test is evidenced.
- Security findings are tracked with severity, owner and verification evidence.

### Known follow-up items from the latest repository security notes
- Supabase leaked-password protection was reported disabled and requires an owner Dashboard action.
- The published education class catalogue policy needs confirmation that it exposes only intended published metadata.
- Role-by-role and cross-account authorization tests remain necessary.
- Production response headers must be checked on the final deployed hostname.
- These are previously recorded findings and must be rechecked before acting; do not assume they describe the live system today.

## Priority 2 — Messaging and notifications

### Messaging
- [ ] Verify real-time one-to-one message delivery with two independent authenticated accounts.
- [ ] Add inbox filters: All, Unread, Archived, Pinned and Message Requests.
- [ ] Add reply, forward, edit, delete, copy and message reactions with server-side ownership rules.
- [ ] Add read receipts, typing indicators and carefully scoped online / last-seen presence.
- [ ] Add secure image, video and file sharing with MIME, size, ownership and access controls.
- [ ] Add voice messages and conversation search.
- [ ] Add group conversations, membership management, group roles and invite controls.
- [ ] Add block, report, mute and message-request privacy controls.

### Notifications
- [ ] Add a desktop/mobile notification entry with unread count.
- [ ] Support notifications for messages, friend activity, likes, comments, mentions, story reactions and calls.
- [ ] Add read/unread state, mark-all-as-read and user notification preferences.
- [ ] Prevent duplicate delivery and enforce recipient-only visibility.

### Acceptance criteria
- Two-account real-time tests pass; a third unrelated account cannot read either account's private messages.
- Notification delivery, read state and recipient authorization are persisted and tested.
- Realtime subscriptions are cleaned up when changing conversations or leaving a page.

## Priority 3 — Friends and social graph

- [ ] Friend requests: send, accept, reject, cancel and remove.
- [ ] Separate Friends, Followers and Following systems.
- [ ] Friend suggestions and mutual connections.
- [ ] Block / unblock and report flows.
- [ ] Profile visibility and audience controls.
- [ ] Server-side rules for duplicate requests, self-follow, blocked relationships and private profiles.

**Acceptance criteria:** relationship counts and lists are derived from database records; users cannot forge relationships or view restricted profile data.

## Priority 4 — Calling system

### Delivery phases
1. [ ] One-to-one voice calls.
2. [ ] One-to-one video calls.
3. [ ] Group voice and group video calls are **OFF / DEFERRED for now**. Do not expose group-call UI, endpoints or enablement flags until the Owner explicitly approves a future phase.

### Architecture constraints
- Use WebRTC for audio/video media transport; do not send media streams through Supabase database rows or Realtime.
- Use Supabase only for authenticated call setup/signaling and call metadata/history where appropriate.
- Restrict signaling to the two authorized conversation members; validate caller identity and conversation membership server-side.
- Use STUN/TURN for network connectivity. Issue short-lived TURN credentials server-side; monitor relay bandwidth and cost.
- Handle microphone/camera permissions, busy/rejected/missed/ended states, reconnects, timeouts and cleanup of media tracks/subscriptions.
- Enforce blocking, user call preferences, abuse reporting and call initiation rate limits.

### Acceptance criteria
- Two-account call setup and teardown tests pass on supported browsers/devices.
- Unauthorized third accounts cannot join or inspect signaling.
- Supabase stores metadata/signaling only, not audio/video media.
- Network quality, TURN usage, failure rates and operating costs are observable for one-to-one calling.
- Group voice and video calling remain disabled; no group-call implementation or rollout is authorized by this roadmap.

## Priority 5 — Home Feed and Story

### Home Feed
- [ ] Text, photo and video posts.
- [ ] Like, comment, reply and share interactions.
- [ ] Save, edit and delete with ownership checks.
- [ ] Pagination / feed loading and media optimization.
- [ ] Reporting, moderation and abuse controls.
- [ ] Realtime updates where they provide clear value without excessive subscriptions.

### Story
- [ ] Camera and gallery capture; photo and video stories.
- [ ] Location, mention, link and background stickers.
- [ ] Voice Story, Story Translation and Reaction Insights.
- [ ] Audience / privacy controls and reporting.
- [ ] Music search and recommendations through an authorized/licensed provider.
- [ ] Store licensed track identifiers and metadata, not unauthorized copies of copyrighted audio.

### Product decisions to preserve
- Do not add Save as Draft, scheduled stories, story sharing or accessibility text unless separately approved.
- Story Highlights and Profile Videos are deferred for now.

## Priority 6 — Account and Profile

- [ ] Profile photo and cover photo workflows: camera/gallery, crop, position, zoom, explicit save and remove.
- [ ] Keep previous media intact if a replacement upload fails.
- [ ] Bio directly below the profile header.
- [ ] Personal Background and Interests & Lifestyle sections; omit empty optional fields.
- [ ] Separate Personal Details page; Change Name remains a separate flow within Personal Details.
- [ ] Automatic username creation after registration and unique NEXTGEN ID.
- [ ] Privacy controls, active sessions and login history.

### Profile layout decisions
1. Profile Header
2. Bio
3. Personal Background
4. Interests & Lifestyle
5. Tabs: Posts, Photos, Stories, Liked Posts, Friends

Do not add Verified Badge, Videos, Story Highlights, Profile QR, Website/Social Links or Change Password to the initial Profile area. Friends, Followers and Following remain separate systems. Display Name changes use the approved 55-day cooldown and server-side validation; they do not change username, NEXTGEN ID, email or phone.

## Priority 7 — Admin and Owner Panel

- [ ] User search, account status and safe account actions.
- [ ] Owner-controlled role and permission assignment; least-privilege Super Admin and Admin scopes.
- [ ] Moderator access restricted to the Moderator's own Business Tools workspace.
- [ ] Community moderation queue and audited decisions.
- [ ] Subscription/payment operations and transaction review.
- [ ] Security events, audit logs and system health dashboard.
- [ ] Strict separation between User Panel and Admin Panel.
- [ ] Owner Panel remains a separate secure Android application as previously specified.

**Acceptance criteria:** every admin action is protected by server-side authorization; UI hiding is never treated as an access-control mechanism.

## Priority 8 — Subscription and payment

- [ ] Subscription Management as the sole subscription/payment management area.
- [ ] Plans: Pro ৳186/month and Business ৳378/month; durations: 1 month, 6 months and 1 year.
- [ ] bKash, Nagad and Rocket payment instructions on a separate page, with receiver details configured by the Owner.
- [ ] TxID submission and durable request history.
- [ ] Server-side verification/reconciliation before activating a subscription.
- [ ] Expiry notices, renewals, failed-payment handling, refunds and audit history.
- [ ] Signed webhook verification for any gateway that supports callbacks.

**Acceptance criteria:** a client-submitted TxID or browser status cannot mark a payment as paid; subscription state changes only after trusted server-side verification.

## Priority 9 — Performance, reliability and user experience

- [ ] Mobile and desktop responsive checks for all relevant pages.
- [ ] Measure page load, interaction latency and database query performance.
- [ ] Use pagination and bounded queries; avoid loading unbounded message/feed histories.
- [ ] Optimize image/video sizes and use suitable caching/CDN behavior.
- [ ] Reduce unnecessary Realtime subscriptions and unsubscribe on navigation.
- [ ] Add loading, empty, error and retry states.
- [ ] Improve offline/reconnect behavior without treating stale browser data as authoritative.
- [ ] Maintain Bengali and English usability, keyboard navigation and accessibility.
- [ ] Add service health, error and performance monitoring.

**Acceptance criteria:** changes are supported by before/after measurements and regression tests on mobile and desktop.

## Suggested delivery sequence

| Phase | Focus | Exit condition |
|---|---|---|
| 0 | Audit and baseline | Findings, owners and reproducible test baseline documented |
| 1 | Security and database | Critical authorization/security blockers resolved and verified |
| 2 | Messaging and notifications | Two-account realtime and notification tests pass |
| 3 | Friends and social graph | Relationship/privacy isolation tests pass |
| 4 | One-to-one calling | Voice then video call tests pass; TURN cost observed; group calls remain OFF |
| 5 | Feed and Story | Media, privacy, moderation and licensed music checks pass |
| 6 | Account/Profile | Profile and personal details workflows pass |
| 7 | Admin/Owner | Role matrix and privileged action tests pass |
| 8 | Payments | Server-side verification and lifecycle tests pass |
| 9 | Performance and launch | Monitoring, backup/restore, accessibility and release checks pass |

## Status tracking convention

Use these labels when updating this document:
- **Planned:** agreed scope, no implementation claim.
- **In progress:** code or schema work exists on a review branch.
- **Implemented, unverified:** code is present but required tests or live checks are incomplete.
- **Verified:** acceptance criteria passed with linked test evidence.
- **Blocked:** waiting for owner action, credentials, provider configuration or an external dependency.

Do not mark an item Verified based only on a mockup, static assertion, skipped test or successful build. Keep live migrations, production deployment and PR merge behind explicit owner approval.
