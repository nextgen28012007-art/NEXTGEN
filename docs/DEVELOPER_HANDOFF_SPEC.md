# NEXTGEN Developer Handoff Specification

**Status:** Architecture handoff baseline — design/specification only; implementation and release verification remain separate.
**Owner scope baseline:** 2026-12-29. **Source of truth:** `docs/ARCHITECTURE.md`, `docs/ARCHITECTURE_DECISIONS.md`, this document and the linked contracts. If an older note conflicts, the latest accepted ADR wins.

## 1. Non-negotiable delivery rules

- Build the ordinary User Panel only. Admin Panel, Owner Panel, Super Admin, Admin and Moderator UI/routes/menus/API design are deferred until the Owner explicitly resumes that work. Do not add administrative surfaces to the User Panel.
- Active product scope: social core (Home, Profile, Friends, Messaging), NEXTGEN AI, Business, Education and Design. Community is subject to its separately approved release/availability decision. Tools and Developer are excluded. Do not revive legacy modules.
- Supabase Auth is identity/session authority; Supabase PostgreSQL is durable source of truth. Browser storage is transient UI state only.
- Do not claim a feature complete because a route, mock, button, schema or preview exists. Complete means end-to-end behavior, server authorization, persistence, errors, accessibility, responsive behavior and tests all pass.
- Do not change production, apply migrations, alter Auth/Cloudflare settings, merge PRs or deploy without explicit Owner approval.
- No secrets, OTPs, passwords, access tokens or payment credentials in logs, source, screenshots or test reports.

## 2. Global application shell

### Desktop layout
1. Global header: NEXTGEN brand, global search, notifications and signed-in account entry.
2. Primary navigation: Home, Profile, Friends, Friend Requests, Features, Messaging, More, Notifications.
3. Main content region: route-specific page title, breadcrumb/back affordance where needed, primary content and contextual actions.
4. Responsive side panels may be used only when they do not duplicate or hide essential mobile actions.

### Mobile layout
- Preserve the same information architecture; collapse navigation into a compact menu/bottom navigation according to the existing approved visual system.
- Keep primary actions reachable, forms scroll-safe, dialogs within viewport, and keyboard focus visible.
- Never create a mobile-only shortcut that violates scope (e.g. Dashboard/Subscription in More or legacy Tools/Developer entries).

### Shared states and components
Every data-backed page defines: initial/loading, skeleton where appropriate, empty, populated, validation error, permission denied, network/server error, retry, success and stale/offline state where relevant. Destructive actions require a clear confirmation and truthful completion feedback. Forms require labels, keyboard operation, field-level errors and preserved safe input on recoverable errors.

## 3. Route and page responsibility map

| Route / surface | Responsibility | Primary actions | Must not contain |
|---|---|---|---|
| `/` Home | Feed, post creation, Stories entry | Create text/photo/video post; create Story; react/comment/share where enabled | Secondary post composer elsewhere |
| `/profile/` Profile | Public profile view and My Content | View own/other profile, content tabs, Photos filtered view | Feed-post composer; Stories mixed into My Content |
| `/profile/personal-details.html` | Edit display identity details | Edit display name; display system-assigned username read-only | Admin controls |
| `/friends/` | Friends, requests, followers/following, blocked list, discovery | Accept/reject/cancel, follow/unfollow, unfriend, block/unblock | Cross-user private data |
| `/features/` | Approved workspace launcher | Open AI, Business, Education, Design; Community only when enabled | Tools, Developer, Admin |
| `/messaging/` | Direct messaging | Conversation list, open thread, send text, read state, block/report as approved | AI & Smart Messaging |
| `/more/` | Secondary account/support/security/notification destinations | Navigate to permitted account/help/settings pages | Dashboard, Subscription Management, Admin/Owner |
| `/search/` | Search approved and accessible destinations/content | Search, filter, open result | Hidden/deferred or excluded routes |
| `/ai/chat.html` | General AI chat | New chat, send, history, delete conversation | Unverified provider promises; Education tutor behavior |
| `/business/` | Business workspace | Workspace, profile, products, customers, orders, team, invoices, reports | Cross-tenant access |
| `/education/` | Education hub and learning catalogue | Select education type, browse, enroll, learn, assess | Unapproved tutor/explanation AI |
| `/design/` | Design editor | Create/edit/save/open/export project | Permanent storage of exported deliverables |
| `/community/` | Community experience, only if release enabled | Feed, filters, comments, reactions, reports | Assumed live availability before rollout approval |
| `/account/auth.html` | Sign in, registration, recovery, MFA | Auth flows described in section 4 | Role selection/trusted browser role claims |
| `/account/profile.html` | Account profile settings | Update allowed profile fields | Editing another user's profile |
| `/account/security.html` | Password, TOTP and sessions | Change password, enroll/verify/remove TOTP, sign out sessions | Secret display/logging |
| `/account/privacy.html` | Privacy preferences | Update discoverability and preferences | Preferences that are not enforced downstream |
| `/account/notifications.html` | Notification settings/inbox | Preferences, mark read, refresh | Private data from other users |
| `/account/workspace.html` | Personal workspace | CRUD own tasks/notes/items | Shared access without explicit policy |
| `/account/activity.html` | Own account activity | Filter/view own activity | Passwords, OTPs, raw tokens |
| `/account/data.html` | Data export and account requests | Export, request/cancel deletion, view status | False claim of immediate deletion if asynchronous |

Route presence is not approval to expose a route. The route registry and actual main-branch navigation must be reconciled before implementation sign-off.

## 4. Authentication screen and workflow specification

### Sign-in
Fields: email, password; show/hide password; submit; forgot-password link; registration link; accessible loading/error feedback.
Flow: validate client format -> Supabase Auth sign-in -> handle email confirmation/MFA requirement -> load session and profile -> route to intended safe destination or Home. Do not accept a role or user ID from the browser as authority. Rate-limit attempts and avoid account enumeration in error copy.

### Registration
Fields: display name if required by product, email, password, confirm password, terms/privacy consent if approved. Validate password policy and matching values. Server/provider creates standard member identity only; browser cannot select role. Send email verification. Email OTP remains exactly 8 digits. Expiry, resend cooldown, attempt throttling and one-time verification must be enforced. After successful verification, continue through the normal authenticated/MFA gate and then enter the User Panel; do not force a redundant second registration/login cycle.

### Forgot password
Accept email and always return a neutral response that does not reveal whether an account exists. Trigger Supabase recovery email using an allowlisted redirect URL. Apply rate limits and resend cooldown. Never log the address with recovery tokens or reveal token values.

### Recovery verification and reset
Accept the provider-issued recovery link/session or supported recovery code according to the actual configured Supabase flow. Verify recovery state before showing the new-password form. Require new password + confirmation and enforce password policy. Call the supported Supabase password update operation only within a valid recovery session. Show success only after provider confirmation. Define whether other sessions are revoked; verify actual provider behavior and explicitly sign out/revoke sessions when required. Expired/used links return a safe restart path.

### MFA / TOTP
Enrollment: authenticated user requests enrollment -> show QR/secret once through provider flow -> verify challenge -> factor becomes verified. Sign-in: when provider requires MFA, show challenge -> verify -> continue. Removal requires fresh authentication/challenge and clear confirmation. Email OTP length (8) and TOTP length are separate settings. Owner requested 8-digit TOTP, while current E2E expects 6; do not fake or silently change. Verify deployed Supabase capability first; document provider limitation and request Owner decision if unsupported.

### Authentication security and audit
- Never store passwords or OTPs in application tables/localStorage/logs.
- Use Supabase Auth session handling; protect redirect destinations against open redirects.
- Log event type, actor UID, timestamp, outcome and minimal risk metadata only; redact secrets.
- Test enumeration resistance, expired/replayed OTP, wrong code, resend spam, brute-force throttling, invalid redirect, expired recovery, cross-account recovery, session revocation and MFA bypass attempts.
- Mandatory Authentication Release Gate: real-account E2E for sign-in, fresh registration + email delivery + 8-digit verification, forgot-password email, recovery verification, password reset, MFA and session behavior. UI-only evidence does not pass.

## 5. Module workflows and boundaries

### Home / social content
- Home is the sole feed-post creation entry point. Composer supports only release-approved text/photo/video types and validates size, MIME and audience.
- On submit: authenticate -> validate -> persist through Supabase with ownership and RLS -> show published state only after server success -> refresh feed.
- Profile My Content reads the author's published content; Photos is a filtered subset. Stories have separate create/view/archive/highlight lifecycle and are never mixed with feed posts.
- Define pagination, duplicate-submit prevention, optimistic rollback, report/block behavior and deletion semantics.

### Profile
- Separate identity details from interests/background/bio where the UI offers those sections.
- Username is system-assigned and read-only in the User Panel. Do not expose a username-edit control or username-change API. Validate/display the assigned value safely; any future username reassignment requires a separate Owner-approved policy.
- Other users see only fields permitted by privacy settings. Profile changes must invalidate/refetch relevant cached views.

### Friends
- Distinguish pending inbound, pending outbound, accepted friends, followers, following and blocked users.
- Every transition is server-authorized and idempotent: accept/reject/cancel, follow/unfollow, unfriend, block/unblock.
- Block policy must define effects on discovery, requests, profile visibility, messaging and notifications. Test with at least two independent accounts.

### Messaging
- Current release baseline is direct text messaging. Define conversation creation, membership, ordered message history, read state, pagination, retries/idempotency, unsend/delete semantics, block/report restrictions and notification privacy.
- AI & Smart Messaging remains disabled. Do not add AI summaries, smart inbox, AI search, AI notification grouping or AI message processing.
- Media and group chat are not assumed enabled unless separately specified and verified.

### General NEXTGEN AI
- Authenticated chat -> server-side Edge Function -> provider -> persist conversation/message -> return response. Provider secrets remain server-side.
- Define quota, payload limit, timeout, retry, fallback provider, duplicate-send guard and user-visible failure. Do not imply fallback is approved unless current Owner/provider decision confirms it.
- Education AI is separate and must follow the Education scope below.

### Business
- Workspace selection is always scoped to memberships. Every read/write validates membership and role server-side.
- Product/stock/order mutations use transactional RPCs where concurrency matters. Order creation locks/decrements stock atomically; permitted cancellation restores stock atomically; shipped orders cannot be cancelled through the pre-shipment path.
- Customer, service profile, team access, invoice and report actions require ownership/tenant isolation. Test two unrelated accounts and membership revocation.

### Education
- Support School, College, Polytechnic, University, Skills and Online Courses with catalogue filters and level-specific metadata.
- Define learner journey: discover -> course details -> enroll -> lessons/progress -> quizzes/practice -> results/history.
- Define educator/institution workflows only where the current release explicitly supports them; do not imply teacher uploads, grading, certificates or institution administration are live without verified specs and implementation.
- Dedicated NEXTGEN Education AI: question generation and practice-test/exam administration only. It is not a lesson tutor and does not explain lessons/answers.
- Official video classes must be selected from the verified official NEXTGEN channel catalogue, not arbitrary pasted URLs.

### Design
- Editor workflow: choose preset/custom canvas -> add/edit/move/delete elements -> save/open -> export PNG/JPG/PDF -> download directly to device.
- Persist only temporary project working data when needed. If not exported, purge project and associated assets permanently no later than 48 hours after last edit/activity. Enforce server-side expiry/purge with retries and monitoring; client timer alone is insufficient.
- Exported deliverables are not stored in Supabase. Define upload validation, export failure recovery and mobile fidelity.

### Community
- Keep behind its separately approved availability/release decision. If disabled, remove entry points and prevent route access consistently. If enabled later, define feed, filters, posts, comments, reactions, reports, moderation/abuse handling and RLS before release.
- Do not add deferred Admin/Moderator UI as a workaround.

## 6. API, data and authorization contract

For every action document: route, actor, input schema, validation, table/RPC/Edge Function, authorization predicate, success response, error codes, idempotency key, rate limit, audit event, retention/deletion and test cases. Reuse `backend/API_CONTRACT.md` and the live schema verification report; do not invent a table or endpoint and claim it exists.

Baseline rules:
- Direct table operations only when grants and RLS safely express the operation.
- Sensitive multi-row changes use narrowly scoped RPCs with explicit auth.uid(), ownership and state-transition checks.
- Edge Functions verify JWT, payload and resource ownership; provider secrets are server-only.
- Tenant data always includes a server-enforced tenant/workspace membership predicate.
- Never trust client-supplied owner IDs, roles, paid state, moderation state or verification status.
- All list endpoints define stable ordering, cursor pagination and bounded page size.
- Mutations that can be retried define idempotency/duplicate protection.
- Storage policies define bucket privacy, object ownership, size/MIME limits, signed URL lifetime and deletion.

## 7. Cross-cutting quality and operational requirements

- Accessibility: semantic headings, labels, keyboard support, visible focus, screen-reader status announcements, contrast and reduced-motion support.
- Responsive: verify narrow Android viewport, tablet and desktop; no clipped forms/dialogs or inaccessible primary controls.
- Security: RLS/grants audit, two-account isolation, negative authorization tests, input validation, rate limits, safe headers, secret scanning and dependency review.
- Reliability: timeouts, retries with backoff where safe, idempotency, pagination, empty/error states, observability and rollback.
- Privacy: notification previews and activity logs minimize sensitive content; never record credentials, OTPs or tokens.
- Data lifecycle: every table/object has owner, purpose, retention, export, deletion and recovery behavior.
- Operations: migration plan, backup/restore evidence, environment variable inventory, deploy/rollback steps and monitoring owner.

## 8. Developer task order and acceptance gates

1. Inventory main routes, controls, schemas, policies and current CI; flag conflicts rather than silently changing product decisions.
2. Implement global shell/navigation scope corrections in a dedicated reviewed change.
3. Complete Authentication flows and pass the Authentication Release Gate with real test accounts.
4. Complete Home/Profile/Friends/Messaging workflows and multi-account tests.
5. Complete AI/Business/Education/Design workflows against their specific contracts.
6. Resolve Community availability as a separate Owner-approved release decision.
7. Complete account privacy, notifications, export/deletion and retention workflows.
8. Run full CI, accessibility/responsive checks, security negative tests, backup/restore and production configuration review.

Each task must carry: owner, exact routes/files, API/data contract, dependency, acceptance criteria, automated/manual evidence, rollback note and status. A gate is **Blocked** if a required external setting/provider capability is unknown; do not mark it complete by assumption.

## 9. Explicit exclusions and unresolved decisions

- Admin/Owner/Super Admin/Admin/Moderator surfaces and architecture: deferred.
- Tools and Developer: excluded.
- Messaging AI: disabled.
- Community availability: governed by separate decision/rollout record.
- TOTP 8-digit support: verify actual Supabase capability; current test contract mismatch remains unresolved.
- Automatic bKash/Nagad/Rocket settlement: not claimed; TrxID is a request, manual review remains unless verified provider integration exists.
- Any provider, schema, route or feature not evidenced in the repository/live environment remains a dependency or open item, not an implementation fact.
