# NEXTGEN Architecture Completion Specification

**Scope:** Architecture responsibilities for the currently approved ordinary User Panel only. This document closes cross-cutting design gaps; it does not authorize implementation, production changes, or Admin/Owner architecture.
**Status:** Design contract. Runtime evidence is tracked separately in FINAL_INTEGRATION_MATRIX.md.
**Authority:** Latest Owner-approved ADRs override this document. Supabase is the durable source of truth.

## 1. System context and trust boundaries

### Components
- End-user browser/mobile webview: untrusted presentation client.
- Cloudflare Pages/Workers: static delivery and explicitly scoped edge behavior; never a substitute for database authorization.
- Supabase Auth: identity, session, email verification, recovery and provider-supported MFA.
- Supabase PostgreSQL: durable state, constraints, RLS, transactions and scoped RPCs.
- Supabase Storage: private object storage governed by bucket/object policies and signed access where appropriate.
- Supabase Edge Functions: authenticated server-side orchestration and provider integrations; secrets remain server-side.
- External providers: AI, email delivery and any future payment/media providers; each is an independent trust boundary.
- GitHub: source history, review, CI and release provenance.

### Trust rules
1. The client is always attacker-controlled. Treat every request, route parameter, form value, cached object and client-side role/ownership claim as untrusted.
2. Supabase Auth establishes identity; database authorization establishes access. A valid JWT alone does not authorize access to another user's or tenant's rows.
3. RLS/grants are the default data boundary. RPC/Edge Function code must repeat resource ownership, membership, state and input checks appropriate to its operation.
4. Provider secrets, service-role credentials, SMTP credentials and signing keys never enter browser bundles, public repository files, URLs or logs.
5. Signed URLs are bearer credentials: keep lifetimes minimal, avoid analytics/referrer leakage and revoke/delete underlying objects when access must end.
6. Cache entries are not authority. Re-check authorization on every server operation and invalidate tenant/user-scoped cache on account or workspace changes.

## 2. Data consistency, realtime and concurrency

- PostgreSQL commit is the success boundary for durable mutations. UI optimistic updates must be reversible and must never be presented as confirmed before commit.
- Use database constraints for uniqueness, foreign-key integrity, valid state and nonnegative inventory wherever applicable.
- Use a single transactional RPC for multi-row invariants (e.g. order + items + stock decrement; cancellation + stock restoration; membership/state transition). Do not split such operations into client-side sequences.
- Define idempotency for retryable creates and external callbacks. A repeated request with the same operation key must not create duplicate posts, messages, orders, payment requests, assessment attempts or notifications.
- Lists use deterministic ordering with a unique tie-breaker and bounded cursor pagination. Offset pagination is allowed only for small bounded administrative-free lists where mutation drift is acceptable.
- Realtime is a notification of change, not the source of truth. On reconnect, app resume, subscription gap or event-order ambiguity, re-fetch authoritative rows and reconcile by stable IDs/version/timestamps.
- For concurrent edits, use updated_at/version compare-and-set or a domain-specific transaction. Return a conflict state instead of silently overwriting another change.
- Never assume exactly-once delivery from network, browser, Realtime or provider callbacks. Design for at-least-once delivery with deduplication.

## 3. Cross-module authorization model

| Resource | Required authorization predicate |
|---|---|
| Profile | authenticated owner for writes; public/private field projection for reads |
| Home content and media | author ownership plus audience/privacy and block rules |
| Friends/follows/blocks | actor is a participant; valid relationship transition; block restrictions take precedence; after A unblocks B, A cannot re-block B for 16 hours |
| Messages | authenticated active conversation member; sender identity derived from auth.uid(); membership checked on every operation |
| Business | active workspace membership plus explicit workspace role/capability; workspace ID from authorized membership, not trusted client input |
| Education | published/available catalogue visibility; learner owns enrollment/progress/attempt; educator/institution actions only if separately implemented and authorized |
| Design | project owner for read/write/export; expired/purged project inaccessible |
| Payments | requester owns submission; only trusted review/provider path can approve/activate; client cannot set paid/approved |
| Notifications/activity | recipient/actor scope; never allow arbitrary user IDs to enumerate another user's private activity |
| Account export/deletion | re-authenticated account owner; server-controlled processing and status |

Negative authorization tests are mandatory: anonymous, wrong owner, unrelated workspace member, blocked counterpart, removed member, expired session and tampered resource ID must be denied.

## 4. Failure-mode and recovery contract

| Failure | Required behavior |
|---|---|
| Auth provider unavailable | Keep user signed out or preserve valid existing session according to provider result; explain retry; never fabricate auth success |
| Network loss during mutation | Mark outcome unknown where commit status is uncertain; reconcile by idempotency key before retry |
| Database/RPC error | Show safe actionable error; log correlation ID; do not expose SQL, policy internals or secrets |
| Realtime disconnect | Show stale/offline indication where relevant; reconnect and fetch authoritative state |
| Storage upload interrupted | Keep recoverable local selection where safe; clean orphaned partial objects server-side; retry without duplicate records |
| AI provider timeout/quota | Bounded timeout; clear retry option; do not silently switch provider unless approved; avoid duplicate billing/send |
| Email delivery delay | Keep verification/recovery pending with resend cooldown; never bypass verification |
| Workspace membership revoked | Stop writes immediately; clear tenant cache and return to an authorized workspace/home |
| Payment review pending | Display pending only; do not activate paid entitlements until trusted approval |
| Background purge failure | Retry idempotently, alert operations owner, and ensure overdue temporary assets are not exposed indefinitely |
| Export/deletion job failure | Preserve explicit pending/failed status, retry safely and never report completion prematurely |

All user-facing errors use stable error categories (validation, unauthenticated, forbidden, not-found, conflict, rate-limited, unavailable, internal) with correlation IDs. Internal logs may include technical context but never credentials, OTPs, raw tokens, provider secrets or private message bodies.

## 5. Observability and operational ownership

Every production service/workflow must define an operational owner before release. Minimum signals:
- request count, latency distribution and error rate by route/function/RPC;
- authentication verification/recovery delivery and failure rates without exposing email tokens;
- database/RPC failures and authorization-denial rates;
- Storage upload/download failures and orphan cleanup;
- AI provider latency, timeout, quota and fallback usage (provider identity only where policy permits);
- message send/reconciliation failures and notification lag;
- payment requests by pending age and review outcomes, without logging sensitive payment data;
- Design purge backlog, oldest overdue project and retry failures;
- export/deletion queue age and terminal failures;
- scheduled job last-success time and duration;
- backup completion, restore-drill result and migration version.

Logs must be structured, access-controlled, retention-bounded and correlated by opaque request ID. Alert thresholds and SLO numbers are intentionally not invented here: the Owner/operations owner must approve targets based on expected traffic, cost and support capacity before Production. A dashboard without alert ownership is not operational readiness.

## 6. Environments, configuration and secret management

- Maintain separate development/test/staging/production Supabase projects and Cloudflare environments where supported; never point automated destructive tests at production.
- Each environment has an explicit inventory of public config, server-only secrets, callback/redirect allowlists, allowed origins, storage buckets, Edge Functions and migration version.
- Public Supabase URL and publishable/anon key may be in the client; their safety depends on grants/RLS, not secrecy.
- Service-role keys, AI keys, SMTP credentials, payment provider credentials and signing secrets are server-only and supplied through managed environment secrets.
- No secret is committed to Git, printed in CI, included in build artifacts or placed in query strings.
- Test fixtures use dedicated accounts and synthetic data. Clean up test records without deleting shared or production data.
- Configuration drift is detected by a release preflight; undocumented dashboard-only settings are blockers.

## 7. Database change and migration architecture

Every migration/change must include:
1. verified current schema and dependency inventory;
2. forward migration with deterministic ordering and safe re-run strategy where feasible;
3. constraints/indexes/RLS/grants and function search_path/EXECUTE ACL review;
4. compatibility plan for old and new app versions during rollout;
5. data backfill plan and bounded batch strategy if needed;
6. rollback or forward-fix plan, including irreversible data operations;
7. migration test on a disposable/staging project;
8. RLS positive and negative tests for anonymous, owner, second user and cross-tenant actors;
9. post-migration verification queries and expected results.

Never modify production schema manually outside version-controlled migrations. Avoid destructive migration in the same release as a client dependency removal unless backward compatibility is proven.

## 8. Storage and media architecture

For every bucket define: private/public classification, owner path convention, allowed MIME types, maximum size, image/video processing policy, upload authorization, download authorization, signed URL lifetime, overwrite behavior, orphan cleanup, retention and account-deletion behavior.

- A path prefix is not authorization; Storage policies must bind object ownership to auth identity and domain membership.
- Validate actual file content/type and size server-side where supported; do not trust filename or browser MIME alone.
- Strip unnecessary metadata from public media where privacy requires it.
- Deleting a database row must also trigger controlled object cleanup; partial failure must be retryable.
- The known missing `profile-media` bucket reference must be resolved by either implementing a verified private bucket/policy or changing the client to an existing approved storage design. Do not create a bucket ad hoc without migration/policy/test evidence.

## 9. Privacy, retention, export and deletion semantics

- Each data domain must declare owner, purpose, classification, collection minimization, visibility, retention trigger, deletion behavior, export behavior and provider sharing.
- Account deletion is an asynchronous, auditable workflow: re-authenticate, show consequences and exceptions, revoke sessions, process owned rows/objects, invalidate caches and track completion/failure.
- Financial/security records may have retention exceptions only after an explicit policy/legal determination; do not invent a retention duration.
- Export must be generated server-side from an explicit allowlist of user-owned records; exclude secrets, internal risk signals and other users' private content. Deliver through a short-lived authorized download and delete temporary export artifacts after expiry.
- Notification previews, browser titles, push payloads and activity summaries must avoid revealing private message/content details on a locked device.
- Designer project and asset purge must complete within the approved 48-hour maximum after last activity if not exported; monitor overdue items and retries.

## 10. Accessibility and responsive quality gates

- Target WCAG 2.2 AA as the design standard; validate actual contrast, focus, labels, keyboard behavior, screen-reader announcements and error identification.
- Support narrow Android viewports, tablet and desktop without horizontal page overflow or hidden primary actions.
- Respect reduced-motion preferences; snow/decoration must not obscure controls, text or focus indicators.
- Touch targets, zoom, keyboard resize and safe-area insets must be checked on real Android devices.
- Accessibility evidence includes automated scans plus manual keyboard and screen-reader checks; automated score alone is insufficient.

## 11. Release architecture and rollback

A release candidate is built from a reviewed immutable commit and must record:
- approved PRs and Owner decision;
- migration set and resulting schema version;
- environment/configuration diff;
- CI, unit, integration, browser, multi-account and security test evidence;
- dependency/security scan and accessibility/responsive evidence;
- backup status and successful restore drill;
- feature flags/rollout plan and monitoring owner;
- rollback/forward-fix steps and post-deploy smoke tests.

Deployment order: preflight -> backup/restore readiness -> compatible migrations -> deploy application/functions -> smoke tests -> monitor -> expand rollout. If migration is not backward compatible, use a staged expand/migrate/contract sequence. Rollback must not destroy user data or reverse irreversible financial state. Production deployment still requires explicit Owner authorization.

## 12. Architecture completion checklist

- [x] Product boundaries and Owner-approved scope recorded in ADRs.
- [x] System context, trust boundaries and application layers documented.
- [x] Page, route, UI state, workflow, control and navigation contracts documented.
- [x] Supabase Auth, Data API, RPC, Edge Function and storage contracts documented.
- [x] Domain ownership, lifecycle, retention, export and deletion contracts documented.
- [x] Cross-module authorization, consistency, retry and idempotency rules documented.
- [x] Failure modes, observability, environment/secret, migration, storage and release/rollback architecture documented.
- [x] Owner-only product/legal/provider decisions are consolidated in ARCHITECTURE_FINALIZATION_AND_TRACEABILITY.md with an explicit Owner/evidence gate; the Architect does not invent the answers.
- [ ] Runtime implementation, tests, configuration and Production release gates pass; these are not architecture-document completion criteria.

**Architecture-documentation result:** all Architect-owned design deliverables are documented as a coherent baseline. The unchecked runtime line is intentionally outside Architecture responsibility and must not reduce the Architecture documentation completion percentage. See ARCHITECTURE_FINALIZATION_AND_TRACEABILITY.md for the final route, data, API, authorization, localization, lifecycle and decision traceability.
