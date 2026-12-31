# NEXTGEN Architecture — Authoritative Working Specification

**Last reconciled:** 2026-12-29  
**Status:** Architecture specification; implementation and production verification are tracked separately.  
**Primary stack:** Static HTML/CSS/JavaScript + Supabase Auth/PostgreSQL/RPC/Edge Functions. Cloudflare Pages is the current web hosting target.  
**Languages:** Bengali and English.

> **DEVELOPER — READ FIRST:** [00 — Developer Start Here](00_DEVELOPER_START_HERE.md). This is the first document to read before any Blueprint or code. It indexes every specification, explains what each one contains, gives the required implementation sequence and records mandatory developer instructions. Follow its reading order; then open the relevant detailed Blueprint.

## 1. Product boundaries and approved scope

The current product architecture covers:

- Core social shell: Home, Profile, Friends, Messaging and More.
- NEXTGEN AI.
- NEXTGEN Business.
- NEXTGEN Education.
- NEXTGEN Design.
- Community, subject to its separately recorded availability decision and rollout state.
- Ordinary User Panel: authentication, profile, security, privacy, notifications, workspace, activity, data/account requests, help and settings.
- Payment and subscription records, where enabled by the Owner.

The following are **not part of the approved active scope** unless the Owner explicitly reverses the decision: Tools and Developer systems. Existing folders/routes may remain in the repository as legacy code until separately retired; their presence is not approval to expose or extend them.

Dashboard and Subscription Management are not to be placed in the general More menu. Their separate account/payment routes are not thereby automatically deleted.

**Administration UI is excluded.** No Admin Panel, Owner Panel, Super Admin, Admin or Moderator screen, menu, user-facing route, or feature is part of the current User Panel architecture. The Owner will explicitly call for that work later. Existing private authorization/database groundwork is not a reason to expose administrative UI.

## 2. User journeys

### Public and account entry
1. Visitor opens Home or an allowed public landing page.
2. Sign-in/registration is reached from a protected action or account entry.
3. Registration creates a normal member account; role values supplied by the browser are never trusted.
4. Email verification and any required authentication challenge complete before protected account features are available.
5. Authenticated pages obtain the current user from Supabase Auth and rely on RLS for data access.

### Social
- Home is the only creation entry point for feed posts (text/photo/video capability is governed by the approved release scope).
- Published posts belong to the author's Profile under My Content; Photos is a filtered view of the author's photo content.
- Stories are created from Home but remain a separate Stories surface and archive/highlights flow.
- Friends manages requests, accepted friends, followers, following and blocked users.
- Messaging is a separate conversation surface. AI & Smart Messaging is disabled for the current release; do not add AI summaries, smart inbox, AI message search, AI notification grouping or AI message processing.

### Education
Education supports School, College, Polytechnic, University, Skills and Online Courses. The product has a dedicated **NEXTGEN Education AI**. Its approved current role is question generation and practice-test/exam administration; it is not a tutor and must not provide lesson/answer explanations as an Education feature. Official video classes must be sourced only from the verified NEXTGEN official channel catalogue, not arbitrary pasted video URLs.

### Design
Design projects are temporary working data. If temporarily persisted in Supabase while editing, the project and associated temporary assets must be automatically and permanently deleted no later than 48 hours after the user's last edit/activity if not exported. Exported files download directly to the user's device and are not stored in Supabase as exported deliverables.

## 3. System context and request flow

```mermaid
flowchart TD
  Visitor[Visitor / Signed-in member] --> UI[Static NEXTGEN Web UI]
  UI --> Auth[Supabase Auth]
  UI --> API[Supabase Data API]
  UI --> RPC[Scoped PostgreSQL RPC]
  UI --> Edge[Authenticated Edge Functions]
  API --> DB[(Supabase PostgreSQL)]
  RPC --> DB
  Edge --> DB
  Edge --> Provider[Approved external provider APIs]
  UI --> CF[Cloudflare Pages / edge delivery]
  Git[GitHub source, review and CI] --> CF
  Git --> Migrations[Reviewed SQL migration source]
  Migrations -. reviewed and separately applied .-> DB
```

**Trust boundaries:** the browser is untrusted; it holds only the public/publishable Supabase key and the current user's session. PostgreSQL grants/RLS and server-side RPC/Edge Function checks are the authorization boundary. Provider secrets never cross into browser code. A GitHub migration file is source history, not proof that a migration has been applied to the live project.

### Standard authenticated data flow

1. The browser obtains the session from Supabase Auth.
2. The client sends a request with the signed-in user's JWT.
3. Direct table operations are constrained by grants and RLS; sensitive or multi-row actions use narrowly scoped RPCs.
4. Edge Functions validate JWT, payload and resource ownership before using server-side secrets or provider APIs.
5. PostgreSQL commits the durable state; the UI refreshes from the source of truth and displays a truthful result.
6. Retries use idempotency/duplicate guards where the operation can create financial, social or messaging side effects.

## 4. Application layers

| Layer | Responsibility | Authority |
|---|---|---|
| Static web UI | Accessible pages, forms, navigation, previews and responsive presentation | Never an authorization boundary |
| Supabase Auth | Identity, email verification, recovery, session lifecycle and TOTP MFA | Auth provider |
| Supabase Data API | Exposes only granted tables/views/functions | PostgreSQL grants + RLS |
| PostgreSQL | Durable application records, constraints, indexes, transactions and RLS | Source of truth |
| RPC functions | Narrow transactional or privileged operations | Server-side identity/permission checks |
| Edge Functions | Provider/API secrets, AI execution and server-side integrations | JWT validation + server-side checks |
| Cloudflare Pages/Workers | Static delivery, response headers and separately scoped edge workloads | Deployment configuration |
| GitHub | Version control, review, CI and migration source history | Source-of-change record |

**Source of truth:** Supabase PostgreSQL for account, business, education, design, community/social, messaging and payment records. Browser storage may be used only for short-lived UI state; it must not become an alternative durable source of truth.

## 5. Backend and API model

The active implementation is Supabase-native. The old Laravel/MySQL /api/v1 proposal is not the deployed backend and must not be described as a live API. The canonical API contract is in backend/API_CONTRACT.md.

- Browser SDK uses the project URL and publishable key only.
- Authenticated row access uses the signed-in JWT and RLS.
- Multi-row or sensitive mutations use narrow PostgreSQL RPCs.
- AI provider calls use the nextgen-ai-chat Edge Function with JWT verification enabled; provider keys remain server-side.
- Do not add a general-purpose service-role client to browser code.
- Payment submission records a request; it does not prove settlement. Subscription activation follows server-side verification/manual review.
- No public arbitrary code-execution API is approved. Any future code execution must run in a separately isolated sandbox.

## 6. Data domains

- Identity: Supabase Auth users and public.user_profiles.
- User Panel: account activity, privacy preferences, notification preferences/inbox, workspace metadata and account requests.
- AI: conversations, messages and private rate-limit state.
- Business: workspaces/memberships plus store/service profiles, products, customers, orders and order items.
- Education: published official classes, enrollments, lesson progress and quiz attempts; the broader course catalogue and Education AI workflow still require their own verified data model.
- Design: project snapshots and temporary project assets; apply the 48-hour inactivity deletion rule.
- Community/social: posts, comments, reactions, reports, Home feed, friend requests, follows, blocks and cooldown records.
- Messaging: direct conversations, membership, messages and read state.
- Payments: plan catalogue, payment requests and subscription state.

Legacy MySQL/Firebase files are reference/migration history only. They are not the active platform database.

## 7. Security architecture

1. Deny by default.
2. RLS on every table in exposed schemas.
3. Ownership and tenant predicates in policies; TO authenticated alone is not authorization.
4. Use USING and WITH CHECK for update policies.
5. Keep private schemas unexposed and without browser table grants.
6. Keep SECURITY DEFINER code narrowly scoped, in a non-exposed schema where possible, with explicit identity checks, a fixed empty search_path, and restricted EXECUTE grants.
7. Never use user-editable user_metadata as an authorization source.
8. Keep service-role, secret API, SMTP, payment and provider credentials outside the browser and Git.
9. Rate-limit authentication, AI and payment submission; validate payload size and MIME types.
10. Log security-sensitive events without passwords, OTPs, raw tokens or provider secrets.
11. Use HTTPS, safe response headers, dependency review, backup/restore tests and independent security review before production certification.

The current live Supabase verification snapshot is documented in docs/DATABASE_API_SECURITY_VERIFICATION.md. A green browser test is not a penetration test.

## 8. Navigation principles

- The global social navigation is Home, Profile, Friends, Friend Requests, Features, Messaging, More and Notifications.
- Features shows only currently approved active workspaces; legacy Tools/Developer entries must not be treated as approved scope.
- More is for secondary account/support/security destinations. It must not contain Dashboard, Subscription Management or any Admin/Owner destination.
- User Panel has only ordinary account-management destinations.
- Admin-specific UI/routes remain deferred and must not appear in User Panel, More, Features or the global navigation.

Architecture decisions are recorded in docs/ARCHITECTURE_DECISIONS.md.  
Detailed route and page state: docs/PAGE_BY_PAGE_BLUEPRINT.md.  
Detailed controls and destinations: docs/BUTTON_NAVIGATION_MAP.md.

## 9. Completion definition

A page or workflow is complete only when all applicable conditions pass:

- Approved scope and route are correct.
- Every visible control has a defined, working action or is clearly disabled with an honest reason.
- Loading, empty, success, validation, permission-denied, network-error and retry states exist.
- Data persists to the approved source of truth.
- RLS/grants/RPC authorization are tested with multiple accounts and hostile inputs.
- Automated tests pass without silently skipped critical checks.
- Responsive, keyboard, screen-reader and visual regression checks pass.
- Logs, rollback and operational ownership are documented.

A route shell, mock, sample course, preview, passing syntax check or unmerged PR is not a completed feature.

## 10. Release boundary

This document completes the architecture specification baseline. It does not assert that every module workflow, API, live database integration, security control or production deployment is complete. The remaining evidence-based work is listed in docs/FINAL_INTEGRATION_MATRIX.md.


## 11. Developer handoff and interaction-level specifications

The developer-facing screen, workflow, control, state and acceptance baseline is documented in:

- [Developer Handoff Specification](DEVELOPER_HANDOFF_SPEC.md) — global shell, route responsibilities, authentication screen flows, module workflows, data/API/security contract, quality requirements and implementation order.
- [Workflow & Interaction Catalogue](WORKFLOW_INTERACTION_CATALOGUE.md) — global navigation actions, page-level controls, expected outcomes, state transitions and universal interaction behavior.
- [Page-by-Page Blueprint](PAGE_BY_PAGE_BLUEPRINT.md) — route inventory and page responsibilities.
- [Button & Navigation Map](BUTTON_NAVIGATION_MAP.md) — control destinations and navigation boundaries.

These documents define the intended behavior and handoff contract; they do not certify that the corresponding runtime controls or integrations already work. Before coding a route, the developer must compare the specification against current main-branch code, live Supabase schema/RLS and existing tests, then record discrepancies and acceptance evidence. Unverified external settings or provider capabilities remain blocked items, not assumptions.


## 12. Complete design-specification set

- [Developer Handoff Specification](DEVELOPER_HANDOFF_SPEC.md)
- [Workflow & Interaction Catalogue](WORKFLOW_INTERACTION_CATALOGUE.md)
- [UI System & Screen-State Specification](UI_SYSTEM_AND_SCREEN_STATE_SPEC.md)
- [Data Lifecycle & Operations Contract](DATA_LIFECYCLE_AND_OPERATIONS.md)

- [Architecture Completion Specification](ARCHITECTURE_COMPLETION_SPEC.md) — trust boundaries, consistency/concurrency, cross-module authorization, failure recovery, observability, environment/secrets, migrations, storage, privacy, accessibility and release/rollback architecture.
- [Page-by-Page Blueprint](PAGE_BY_PAGE_BLUEPRINT.md)
- [Button-by-Button Navigation Map](BUTTON_NAVIGATION_MAP.md)
- [Supabase API Contract](../backend/API_CONTRACT.md)
- [Database/API/Security Verification](DATABASE_API_SECURITY_VERIFICATION.md)
- [Final Integration Matrix](FINAL_INTEGRATION_MATRIX.md)
- [Architecture Document Consistency Audit](ARCHITECTURE_DOCUMENT_CONSISTENCY_AUDIT.md)

Together these form the current User Panel developer-facing design baseline. They specify intended behavior; they do not assert that runtime implementation, provider configuration, CI, security tests or production deployment are complete. Any unresolved provider/legal/product decision is an explicit implementation blocker and must not be guessed by the developer.


## 13. Final architecture reconciliation

The consolidated [Architecture Finalization & Traceability](ARCHITECTURE_FINALIZATION_AND_TRACEABILITY.md) document is the final cross-module index for canonical routes, logical data ownership, API command/query contracts, ordinary-user authorization, localization, lifecycle rules, explicit Owner decisions and acceptance traceability.

Use it together with the detailed module specifications. It reconciles the later Owner correction that Calling belongs inside NEXTGEN Messages (not a standalone module), keeps group calling deferred, confirms AI & Smart Messaging is disabled, and identifies S09.5 Language and S09.6 Region, Date & Time as separate canonical settings destinations. This is a design baseline only; it does not certify implementation or release.
