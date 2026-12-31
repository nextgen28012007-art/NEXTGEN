# NEXTGEN Architecture Decision Records

**Status:** Accepted decisions for the current User Panel release.  
**Last reconciled:** 2026-12-29.  
**Authority:** Owner-approved product decisions recorded in project context. This document records decisions; it does not authorize deployment, database mutation, or Admin work.

## ADR-001 — Supabase is the platform source of truth

**Decision:** Supabase PostgreSQL is the durable source of truth for identity-linked and module data. Supabase Auth is the identity/session authority. The browser may use local state only for transient interface state, never as a competing durable database.

**Consequences:** Data writes must use authenticated Data API operations, narrowly scoped RPCs, or Edge Functions. RLS and grants enforce ownership and tenant boundaries. Legacy MySQL, Firebase, Laravel and browser-local persistence must not be described as active production architecture unless separately re-approved and implemented.

## ADR-002 — Admin work is deferred and isolated

**Decision:** Admin Panel work is paused until the Owner explicitly calls for it after the User Panel is completed. No Admin, Owner, Super Admin, Admin or Moderator UI/routes/navigation are part of the current ordinary User Panel release.

**Consequences:** Do not create Admin architecture, pages, menus, APIs, schemas, permissions or integrations as part of the current architecture work. Keep existing private authorization/database groundwork isolated; do not expose it through User Panel. PR #44 remains unmerged until explicit Owner approval. No merge or production deployment is authorized by this record.

## ADR-003 — Approved active module scope

**Decision:** Current active scope includes the social core, NEXTGEN AI, Business, Education and Design. Community remains subject to its separately tracked availability/rollout decision. Tools and Developer are excluded from active scope.

**Consequences:** Do not advertise or extend Tools/Developer. Their legacy folders may remain until separately retired. Features navigation and global search must show only approved active workspaces. Preserve unrelated approved modules.

## ADR-004 — Global navigation and More menu boundaries

**Decision:** Global navigation is Home, Profile, Friends, Friend Requests, Features, Messaging, More and Notifications. More contains secondary account, support, security and notification destinations only.

**Consequences:** Dashboard and Subscription Management must not appear in More, including mobile variants, search shortcuts or secondary cards. No Admin/Owner destinations may appear in global navigation, Features or More. This decision concerns menu placement; it does not automatically delete separately approved account/payment routes.

## ADR-005 — Content creation and profile placement

**Decision:** Feed posts (text, photo and video) are created only from Home. Published posts appear on the author's Profile under My Content; Photos is a filtered view of the author's photo content. Stories are created from Home but remain a separate Stories surface with separate archive/highlights.

**Consequences:** Profile Add menus must not become a second post composer. Stories must not be mixed into My Content. All visibility and ownership rules are enforced server-side.

## ADR-006 — Education scope and Education AI boundary

**Decision:** NEXTGEN Education supports School, College, Polytechnic, University, Skills and Online Courses. It has a dedicated NEXTGEN Education AI. For the current approved scope, Education AI supports question generation and practice-test/exam administration; it is not a tutor and must not provide lesson or answer explanations as an Education feature.

**Consequences:** Education AI is a distinct Education capability, not an alias for the general AI module. Official video classes must come only from the verified NEXTGEN official channel catalogue. Course, assessment, result and certificate claims must reflect actual implemented and verified workflows.

## ADR-007 — Messaging AI is disabled for the current release

**Decision:** AI & Smart Messaging is disabled and excluded from current release scope.

**Consequences:** Do not implement AI summaries, smart inbox, AI message search, AI notification grouping or AI-based message processing until the Owner explicitly re-approves them. Messaging reliability, privacy and standard text messaging remain in scope.

## ADR-008 — Design temporary data retention

**Decision:** Temporary Design project data and associated temporary assets stored in Supabase during editing must be automatically and permanently deleted no later than 48 hours after the user's last edit/activity if the user has not exported. Exported files download directly to the user's device and are not stored in Supabase as exported deliverables.

**Consequences:** A server-enforced expiry/purge workflow, retry/monitoring, and deletion of related temporary records/assets/caches under NEXTGEN control are required before this lifecycle can be called implemented. Client-side timers alone are insufficient.

## ADR-009 — Payment verification is manual unless a provider integration is proven

**Decision:** A submitted TrxID/payment request is not proof of settlement. Subscription activation must follow server-side verification or the documented manual review process. No automatic bKash/Nagad/Rocket settlement is claimed without a verified provider integration and signed event validation.

**Consequences:** Prices and plan eligibility must be checked server-side. Browser clients cannot set paid/refunded/approved state. UI must clearly communicate pending/manual review status and must not promise instant activation.

## ADR-010 — TOTP code-length requirement must be capability-verified

**Decision:** The Owner's requested target is an 8-digit TOTP authenticator code. Email OTP is separately required to remain 8 digits. The current User Panel E2E assertion expects a 6-digit TOTP, so the implementation and test contract are inconsistent with the requested target.

**Consequences:** Do not silently treat the current 6-digit test as approval. Before changing the UI or claiming compliance, verify whether the deployed Supabase Auth TOTP implementation supports an 8-digit period/code configuration. If it does not, document the provider limitation and obtain an explicit Owner decision on an alternative; do not fake 8-digit support in the browser. Email OTP remains 8 digits independently.

## ADR-011 — Release completion requires evidence

**Decision:** Documentation, route shells, previews, unmerged PRs, syntax checks and partial/green-but-skipped test runs do not certify a feature or platform as complete.

**Consequences:** Each workflow needs an approved scope, working UI action, data/API contract, server-side authorization, persistence, loading/empty/error/retry states, accessibility/responsive verification, negative-path tests and operational/rollback ownership. Production certification also requires host/Auth configuration checks, backup/restore evidence and independent security review.

## ADR-012 — Re-block cooldown after unblocking

**Decision:** After a user unblocks another account, that same user must not be able to block the same account again until 16 hours have elapsed.

**Consequences:** Enforce the cooldown in the database/backend using the authoritative unblock timestamp; UI timers or client-side checks are not security controls. Reject early re-block attempts with a stable cooldown error and expose the remaining wait only as safe user feedback. The rule is directional: it applies to the same blocker/target pair.

## Cross-cutting architecture requirements

- **Identity:** use the authenticated Supabase user identity; never trust browser-supplied role or user IDs for authorization.
- **Authorization:** default deny; RLS on exposed tables; tenant scoping for Business; narrow RPCs for sensitive/transactional operations.
- **Secrets:** provider, payment, SMTP and service-role secrets stay server-side and out of Git/browser bundles.
- **Input safety:** validate payload size, type, ownership and allowed state transitions on the server; rate-limit sensitive operations.
- **Privacy:** never log passwords, OTPs, raw session tokens or provider secrets; minimize notification previews and private message metadata.
- **Reliability:** design idempotency, duplicate prevention, ordering, pagination, retries and observable failure states for asynchronous workflows.
- **Data lifecycle:** define owner, retention, deletion, export and recovery behavior for every durable data domain before release.
- **Accessibility:** keyboard access, labels, focus behavior, responsive layout and understandable validation/errors are acceptance requirements.
- **Operations:** document migrations, deployment boundaries, monitoring, rollback and backup/restore for every production change.

## Related specifications

- [00 — Developer Start Here](00_DEVELOPER_START_HERE.md) — mandatory first-read index and developer instructions.
- [Authoritative Architecture](ARCHITECTURE.md)
- [Page-by-Page Blueprint](PAGE_BY_PAGE_BLUEPRINT.md)
- [Button-by-Button Navigation Map](BUTTON_NAVIGATION_MAP.md)
- [Supabase API Contract](../backend/API_CONTRACT.md)
- [Database/API/Security Verification](DATABASE_API_SECURITY_VERIFICATION.md)
- [Final Integration Matrix](FINAL_INTEGRATION_MATRIX.md)


## Developer design specification set

The current User Panel design baseline is detailed in [Developer Handoff](DEVELOPER_HANDOFF_SPEC.md), [Workflow & Interaction Catalogue](WORKFLOW_INTERACTION_CATALOGUE.md), [UI System & Screen-State Specification](UI_SYSTEM_AND_SCREEN_STATE_SPEC.md), and [Data Lifecycle & Operations](DATA_LIFECYCLE_AND_OPERATIONS.md). These are implementation contracts, not evidence of runtime completion. Admin remains deferred under ADR-002.
