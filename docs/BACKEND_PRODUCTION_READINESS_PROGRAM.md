# NEXTGEN Backend Production Readiness Program

Updated: 2026-12-31
Status: remediation in progress — NOT production-ready.

This program is the single release gate for the NEXTGEN backend. It covers the approved ordinary User Panel backend only. Admin, Owner, Super Admin and Moderator panels remain deferred; Subscription & Payment remains excluded from the current User Panel scope.

## Release policy

- Do not apply migrations to the live Supabase project during remediation.
- Do not merge to `main`, deploy Cloudflare Pages/Workers, or enable scheduled jobs until the Owner separately approves the release.
- Use a disposable/staging Supabase project for migration execution, RLS, Auth, Storage, Realtime, Edge Function and rollback tests.
- Never request or place passwords, database URLs, service-role keys, TOTP secrets, provider keys or cleanup secrets in chat, source files, CI logs or committed documentation.
- A task is complete only when code, migration, test evidence and environment verification are all recorded. A local/static browser test is not evidence of live Supabase integration.

## Verified starting point

- PR #45 (`build/new-user-panel-from-architecture`) is open and draft; it contains the User Panel foundation and nine branch-only migrations. It is not merged.
- PR #48 is open and draft. Its invoice migration is separate from the invoice/inventory migration on PR #45 and defines a different `issue_business_invoice` signature. These must not both be applied as-is.
- PR #47 is open and contains a backup connection URL workflow fix; it has not been merged or proven by a successful recoverable backup/restore.
- Production project is Supabase project `pmxplsuezcyxcvypvkmt`. Read-only checks previously reported the project healthy, 45 public/private tables with RLS enabled, and one deployed Edge Function (`nextgen-ai-chat`). These counts are a snapshot, not proof of complete feature readiness.
- The branch contains a Community Groups pgTAP test file, but the test has not been demonstrated against the actual production schema.
- Existing Browser E2E evidence covers local static hosting. It does not prove real Supabase Auth, RLS, Storage, Realtime or Edge Function behavior.
- Current Security Advisor warnings include leaked-password protection disabled (plan capability needs confirmation), plus function/RLS and performance notices that require triage.
- No live database mutation, PR merge or production deployment is authorized by this document.

## Workstream A — Migration inventory and dependency graph

- [ ] Export the complete production migration history and compare it with every migration file on the release candidate branch.
- [ ] Compare SQL contents, not just timestamps or filenames, to identify duplicate/equivalent migrations and schema drift.
- [ ] Build an explicit dependency graph for all unapplied migrations, including functions, tables, triggers, policies, indexes, grants and extensions.
- [ ] Identify already-existing objects and make each migration safe for a clean staging database and for the documented production starting state.
- [ ] Resolve migration order and record forward-fix/rollback limitations.
- [ ] Run the entire migration sequence against a fresh disposable Supabase/Postgres environment and a production-like schema snapshot.

**Acceptance:** every migration is accounted for exactly once; the complete ordered sequence applies cleanly twice where intended (idempotency), and the resulting schema matches the expected schema.

## Workstream B — Business invoices and inventory ledger

- [ ] Reconcile PR #45's `business_invoices`, `business_invoice_items`, `business_inventory_movements` and `issue_business_invoice(workspace_id, order_id)` with PR #48's invoice tables and `issue_business_invoice(order_id)`.
- [ ] Keep one canonical invoice schema/RPC contract; preserve required inventory-ledger behavior without duplicate tables or ambiguous function overloads.
- [ ] Verify workspace manager authorization, outsider isolation, cancelled-order rejection, duplicate issuance idempotency, numbering concurrency, immutable customer/item snapshots and audit records.
- [ ] Verify order cancellation/restock and inventory movement ledger reconcile under concurrent transactions.
- [ ] Connect and test the existing Business UI only after the canonical backend contract is stable.

**Acceptance:** one documented invoice RPC and schema; SQL integration tests pass for owner, authorized member, unauthorized outsider, cancellation, idempotency and concurrency.

## Workstream C — Profile, privacy, notification and activity

- [ ] Review profile completion and privacy migration against the existing profile schema and frontend field names.
- [ ] Verify profile field visibility for owner, friend, follower and public viewer, including blocked users.
- [ ] Verify notification destination preferences and delivery-attempt records cannot be read or modified by another account.
- [ ] Verify activity history is self-scoped and deletion semantics do not remove unrelated audit/security records.
- [ ] Verify triggers do not duplicate existing production triggers.

**Acceptance:** pgTAP/RLS tests prove self-only writes, correct visibility, no cross-user leakage and correct deletion boundaries.

## Workstream D — Community Groups

- [ ] Review groups, memberships, posts and all RLS policies.
- [ ] Verify public discovery exposes only intended metadata; private group posts/members are hidden from non-members and pending members.
- [ ] Verify users cannot self-assign owner/admin roles or insert active membership for another account.
- [ ] Verify private join requests, owner/admin approval, rejection, leave, removal and role changes.
- [ ] Extend the existing pgTAP test to cover group admin, moderator, pending, removed, blocked and outsider cases.

**Acceptance:** all pgTAP tests pass in disposable Supabase; negative authorization cases are explicitly tested.

## Workstream E — Authentication, MFA and sessions

- [ ] Review TOTP enrollment, verification, unenrollment, recovery and AAL2 enforcement against current Supabase Auth behavior.
- [ ] Keep email OTP length (8 digits) separate from authenticator TOTP behavior; do not silently change either.
- [ ] Verify session inventory and revoke-other-sessions behavior using real disposable test accounts.
- [ ] Verify session revocation, expired tokens and stale JWT claims cannot bypass sensitive operations.
- [ ] Confirm redirect URLs, email sender/provider, OTP/recovery delivery, rate limits and error handling.
- [ ] Record the leaked-password protection plan limitation and document whether it can be enabled or must be formally accepted.

**Acceptance:** real Auth tests pass for registration, email OTP, sign-in, recovery, TOTP/AAL2, session listing/revocation and cross-account isolation.

## Workstream F — Education and Designer Edge Functions

- [ ] Review Education question generator input validation, authorization, output validation, provider failure handling, rate limits and cost controls.
- [ ] Require provider secret only in Supabase Function Secrets; never in client code or GitHub repository files.
- [ ] Review Designer cleanup authentication, pagination/batching, Storage deletion ordering, retries, idempotency and partial failure behavior.
- [ ] Ensure failed Storage deletion never deletes the associated project row.
- [ ] Configure a dedicated cleanup secret in Supabase Function Secrets and GitHub Actions Secrets; do not disclose it in chat.
- [ ] Verify the scheduled workflow uses least privilege and cannot be triggered by untrusted pull requests.
- [ ] Deploy to staging and test authenticated/unauthenticated requests, provider errors, partial Storage failures and expiry boundaries.

**Acceptance:** both functions pass staging integration tests; Designer cleanup safely handles batches larger than 100 and only deletes expired assets/projects after successful Storage removal.

## Workstream G — Storage, Realtime and API security

- [ ] Inventory all exposed-schema tables, views, RPCs, grants and RLS policies.
- [ ] Review every SECURITY DEFINER function for fixed search_path, explicit auth checks, least privilege and restricted EXECUTE grants.
- [ ] Review views for security-invoker behavior or restricted exposure.
- [ ] Test Storage bucket privacy, object path ownership, signed URL expiry and unauthorized access.
- [ ] Test realtime subscriptions for cross-user and cross-workspace leakage.
- [ ] Triage all Security Advisor errors/warnings and document accepted informational/performance notices.
- [ ] Verify no service-role key, provider secret or cleanup secret is exposed in browser bundles, logs or repository history.

**Acceptance:** no unresolved critical/high security issue; every accepted warning has an owner, rationale and mitigation.

## Workstream H — Backup, restore and operational readiness

- [ ] Correct the encrypted backup workflow and prove it can connect without printing secrets.
- [ ] Produce an encrypted database backup and verify its checksum/decryption.
- [ ] Restore the backup into a disposable project and run schema/data integrity checks.
- [ ] Document separate backup/restore treatment for Storage objects, Auth users/configuration, Edge Function secrets and project settings.
- [ ] Verify logs, monitoring, alert ownership, rate limits and incident response instructions.
- [ ] Verify Cloudflare Pages/Workers configuration, production domain, HTTPS, SPA routes, headers, cache and exact release commit.

**Acceptance:** successful restore drill with recorded timestamp, artifact/checksum and post-restore test evidence.

## Workstream I — CI and release candidate

- [ ] Run JavaScript syntax, unit, browser, pgTAP, migration replay, Auth, Storage, Realtime and Edge Function tests.
- [ ] Run real multi-account E2E with dedicated test accounts; no unexplained skipped tests.
- [ ] Run Business stock/order concurrency tests and invoice numbering concurrency tests.
- [ ] Generate a release candidate report linking exact commit SHAs, workflow runs, test totals, known limitations and rollback plan.
- [ ] Verify all changes are additive or separately approved; no legacy file is modified without explicit approval.
- [ ] Obtain Owner approval for PR review/merge and a separate approval for production deployment.

**Acceptance:** every required test passes or has a formally documented, Owner-accepted exception; release candidate commit is immutable and identified.

## Required final evidence bundle

1. Migration inventory and dependency graph.
2. Staging migration replay logs and schema diff.
3. pgTAP/RLS/Auth/Storage/Realtime test reports.
4. Business invoice and stock concurrency report.
5. Edge Function staging deployment and test report.
6. Encrypted backup and successful restore evidence.
7. Security Advisor triage and secret-exposure scan.
8. Production hosting/domain/configuration checklist.
9. Rollback/forward-fix runbook.
10. Owner sign-off record.

## Current status

All workstreams remain open until their acceptance evidence is attached. This is intentionally conservative: no overall completion percentage is claimed until the complete scope has been measured and verified.
