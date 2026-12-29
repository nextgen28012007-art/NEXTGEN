# 20 — Architecture Closure Audit Snapshot (Read-only)

**Date:** 2026-12-29  
**Branch:** `docs/nextgen-complete-architecture-handoff`  
**Purpose:** Record fresh read-only evidence gathered while closing the remaining architecture work. This is an evidence snapshot, not a completion certificate.

## 1. Scope and safety boundary

This audit used read-only repository fetches and Supabase catalog/SQL inspection. No schema, row, auth, storage, production, deployment, or `main` branch changes were made. Do not treat documentation or a migration file as proof that code or a migration is deployed.

## 2. Confirmed live catalog snapshot

Supabase project reference: `pmxplsuezcyxcvypvkmt`.

Read-only catalog query returned:

| Catalog item | Observed count |
|---|---:|
| Base tables in public/private | 47 |
| Tables with RLS enabled | 47 |
| RLS policies in public/private | 94 |
| Tables with no table policy | 9 |
| Functions in public/private | 69 |
| Views in public/private | 0 |
| Triggers in public/private | 23 |

The nine tables without table policies were:

- `private.ai_request_limits`
- `private.audit_logs`
- `private.business_memberships`
- `private.business_workspaces`
- `private.permissions`
- `private.roles`
- `private.user_permission_grants`
- `private.user_role_assignments`
- `public.user_block_cooldowns`

A separate grants inspection showed service-role table grants for the listed private tables. This is not sufficient to certify safety: schema USAGE, all role grants, function EXECUTE grants, SECURITY DEFINER owners/search_path, call paths and negative authorization behavior still need a complete matrix. The public `user_block_cooldowns` table's grants and intended access path require specific review. RLS enabled does not mean a correct policy exists.

## 3. Repository handoff baseline

The fetched Document 19 exists on the documentation branch and defines:
- approved product scope and exclusions;
- canonical page IDs across Social, Messages/Calling, Notifications, Education, Designer, Account/Admin;
- responsive page-state and control specifications;
- owner-locked data lifecycle and privacy constraints;
- developer build sequence and Definition of Done.

Document 15 explicitly records that route/runtime coverage, complete schema reconciliation, API/Realtime inventory, permission testing, visual package, lifecycle proof and release evidence remain open. Document 19 likewise says the route/API/Realtime mapping, full page-by-page visual design, permission tests and final acceptance still require evidence.

The Document 18 path referenced by the prior index could not be fetched at the expected path during this pass. Resolve its exact repository path before treating it as verified or updating its references.

## 4. Architecture closure register

| Workstream | Current evidence | Closure condition |
|---|---|---|
| Product scope | Owner decisions captured in docs 15/19 | Reconcile every visible route/menu and tests; do not revive excluded modules |
| Routes/navigation | Documented page IDs; prior static audit found More Menu conflict | Extract actual router/link/deep-link definitions and map every page ID |
| Database | 47 tables, all RLS-enabled; 94 policies; 9 tables have no table policy | Full columns/constraints/indexes/policies/grants/functions/storage/migration matrix |
| Authorization | Role tables and service-role grants observed | Verify grants, SECURITY DEFINER and user A/B/moderator/admin/Owner negative tests |
| API/Realtime | Logical contracts documented | Inventory actual endpoints, RPCs, Edge Functions, publications and subscriptions |
| Messaging/calling | Direct conversation tables observed | Prove groups/channels/calls, E2EE protocol/key lifecycle, ordering, expiry and device revocation |
| Education | Education classes table observed | Prove six tracks, course taxonomy/progress and separately permissioned Education AI |
| Designer | Owner lifecycle policy documented | Prove saved-project distinction, temporary 48-hour purge incl. assets/cache, device-only export |
| UI/accessibility | Page IDs and visual standards documented | Approved per-page mobile/tablet/desktop frames and state/accessibility evidence |
| Localization | Requirements documented | Canonical locale registry and end-to-end coverage evidence |
| Tests/release | Existing test paths noted in prior audit | Full CI/E2E/security/accessibility/load/recovery logs and rollback evidence |

## 5. Required next evidence passes

1. Repository route and navigation extraction, including dynamic links, redirects, deep links and More Menu.
2. Migration history comparison between repository migrations and the linked live project; never infer deployment from filenames.
3. Full table/policy/grant/function inventory, including SECURITY DEFINER and search_path review.
4. Edge Function/API/RPC/Realtime/storage inventory with actual call-site mapping.
5. Role-based positive and negative tests; no private message content exposed to admins/moderators or Education AI.
6. Per-page visual package and acceptance criteria, linked to canonical page IDs.
7. Data lifecycle tests for 7-day message expiry, edit/unsend windows, media limits, Designer 48-hour temporary cleanup, deletion propagation and recovery.
8. CI build, unit, integration, RLS, E2E, accessibility, performance/load and restore evidence.

## 6. Owner-locked constraints retained

- Supabase remains source of truth; local storage is temporary UI state only.
- No merge to `main`, production deploy, or live schema/data/auth/storage change without separate explicit approval.
- More Menu excludes Dashboard and Subscription Management.
- Developer and Tools systems remain excluded.
- Messages AI & Smart Messaging remains disabled.
- Education covers School, College, Polytechnic, University, Skills and Online Courses, with separate NEXTGEN Education AI.
- Designer exports download directly to device; temporary editing data under NEXTGEN control is permanently purged no later than 48 hours after last activity.
- Admin/moderator must not access private message content.
- Email OTP remains eight digits.

## 7. Completion rule

Do not mark the architecture 100% complete until every closure condition above has evidence, contradictions are resolved in documentation and code, and the Owner's final acceptance is recorded. This snapshot is a progress/evidence artifact only; it does not certify implementation readiness or production readiness.
