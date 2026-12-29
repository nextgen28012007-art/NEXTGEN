# 17 — Live Supabase Read-only Architecture Evidence

**Audit date:** 2026-12-29  
**Project:** NEXTGEN (`pmxplsuezcyxcvypvkmt`)  
**Audit mode:** Read-only metadata inspection. No SQL DDL/DML, settings change, migration, function deployment, or user-row content inspection was performed.  
**Status:** Partial live evidence; not a security certification or implementation acceptance.

## 1. Project health and database

- Supabase project status returned: `ACTIVE_HEALTHY`.
- Database engine: PostgreSQL 17 (reported version 17.12.0.010).
- Region: `ap-southeast-1`.
- This confirms the project is reachable for database inspection at audit time; it does not establish application uptime or production readiness.

## 2. Physical table and RLS inventory

Read-only catalog inspection returned:

| Schema | Base tables | RLS enabled | RLS forced |
|---|---:|---:|---:|
| public | 39 | 39 | 0 |
| private | 8 | 8 | 0 |

The public schema had 94 policies across 38 tables. The following public table had RLS enabled but no policy row in `pg_policies`:

- `public.user_block_cooldowns`

The eight private-schema tables had RLS enabled and no table policies listed:

- `private.ai_request_limits`
- `private.audit_logs`
- `private.business_memberships`
- `private.business_workspaces`
- `private.permissions`
- `private.roles`
- `private.user_permission_grants`
- `private.user_role_assignments`

**Interpretation:** The absence of policies on private-schema tables may be intentional if they are inaccessible through exposed schemas and only reached through carefully audited privileged functions. It must not be labelled safe without inspecting schema grants, function ownership/security mode, EXECUTE grants, and call paths. The public `user_block_cooldowns` table requires explicit review to confirm intended access behavior. RLS being enabled is not proof that the correct authorization policy exists.

No table in either inspected schema had FORCE ROW LEVEL SECURITY enabled. Review owner/bypass-role access separately; do not infer a vulnerability solely from this fact.

## 3. Applied migration history

The Supabase migration-history API returned applied migration records through the social feed/reaction work dated 2026-12-28. It includes identity/role foundation, private-schema RLS, account/security/privacy, business workspace, AI/payment, community moderation, notifications, Education YouTube classes, payment controls, third firewall, home feed, direct messaging, friends/social graph, and feed replies/reactions.

**Important:** The live migration history is distinct from migration filenames in Git. The developer must compare exact version/name pairs against the repository migration directory and explain any missing, extra, or differently named versions before proposing schema work. This audit did not apply or repair migrations.

## 4. Edge Functions

The project returned one active Edge Function:

| Function | State | Version | JWT verification |
|---|---|---:|---|
| `nextgen-ai-chat` | ACTIVE | 11 | enabled |

This inventory does not establish the function's internal authorization, data retention, prompt handling, rate limiting, or provider-secret safety. Those require source review and tests.

## 5. Supabase security advisory result

The project security/performance/health issue check completed. One warning was returned:

- **Leaked Password Protection Disabled** — Supabase Auth's compromised-password check is not enabled.

No other warning-level finding was returned by this check. This is not a guarantee that no vulnerabilities exist; advisory coverage is limited to the checks reported by Supabase. The previous Owner context indicates this feature may be unavailable on the current plan, so the developer should record plan availability and must not claim it was enabled.

## 6. Open evidence tasks

1. Inspect all 94 public policies individually and verify positive/negative access cases with test identities.
2. Confirm intended access for `public.user_block_cooldowns`.
3. Inspect grants, function definitions, SECURITY DEFINER/INVOKER mode, ownership, and EXECUTE privileges for all private-schema access helpers.
4. Inspect Storage buckets, object policies, signed URL expiry, and lifecycle/cleanup behavior.
5. Compare all applied migration versions with repository migration files.
6. Inspect Realtime publication membership and channel authorization.
7. Generate the final table-to-module map and role-based RLS test matrix.
8. Run approved non-destructive tests and preserve exact commands, commit/version identifiers, logs, and timestamps.

## 7. What this audit does not prove

- It does not prove that every logical architecture entity exists physically.
- It does not prove that every route, API, realtime event, or UI screen is implemented.
- It does not prove Owner/Super Admin/Admin/Moderator permissions are correct.
- It does not prove message expiry, Designer 48-hour cleanup, backup/restore, or deletion workflows.
- It does not prove production UI, deployment, E2E, accessibility, or load-test readiness.

**Conclusion:** Live Supabase metadata inspection has begun and yielded concrete evidence. Architecture remains documented with technical reconciliation and acceptance pending. No live configuration or data was changed.
