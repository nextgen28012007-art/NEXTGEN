# NEXTGEN Security Baseline Audit
**Snapshot date:** 2027-01-01  
**Project:** NEXTGEN Supabase project `pmxplsuezcyxcvypvkmt`  
**Scope:** Read-only database catalog, RLS policies, grants, storage buckets/policies, Supabase security advisor output, and repository release state.  
**Status:** Initial baseline; not a penetration test or legal certification.

## Executive summary
The project is active and has a meaningful security foundation: RLS is enabled on inspected application tables, sensitive operational tables are in a non-exposed `private` schema, storage buckets inspected are private, and user-scoped storage policies exist. No production database changes were made during this audit.

The audit found configuration gaps and items requiring deeper verification. A clean advisor result is not claimed.

## Verified controls
- Supabase project status: `ACTIVE_HEALTHY`.
- Data API exposed schemas previously configured as `public` and `extensions`; `private` is not in the exposed-schema list.
- Catalog inspection showed `anon` has no USAGE on `private`; `authenticated` and `service_role` do have USAGE. This supports internal invoker-wrapper calls but means private-schema grants and function boundaries deserve ongoing review.
- The inspected application tables in `public` had RLS enabled.
- The 10 inspected operational tables in `private` had RLS enabled and no table policies; table grants shown were limited to `postgres` and/or `service_role`, not `anon` or `authenticated`. This is a deny-by-default pattern, but must be revisited if grants change.
- `public.user_block_cooldowns` had RLS enabled and no policies; inspected table grants were only to `postgres` and limited service-role references/trigger privileges, not `anon` or `authenticated`.
- Storage buckets `ai-inputs` and `home-feed` were both private, each with a 1 MiB file-size limit and JPEG/PNG/WebP MIME allowlist.
- Storage policies scoped AI input uploads/reads/deletes to the authenticated user's folder. Home-feed uploads/deletes were owner-folder scoped; reads were gated by `private.can_view_home_feed_image(name)`.
- Privileged role and permission assignment functions checked authenticated identity, verified MFA, role/permission authority, and wrote audit events in the inspected definitions.
- Owner snapshot and payment-review functions checked Owner/MFA authorization in the inspected definitions.
- Existing migration history includes RLS, role assignment, private RPC wrappers, rate limiting, social platform, and security-hardening migrations.

## Findings and follow-up
### F-01 — Leaked password protection disabled
Supabase security advisor reports leaked-password protection disabled (warning). This was previously identified as unavailable on the current project plan. Recheck plan eligibility and enable if available; meanwhile enforce strong password rules and monitor credential abuse. Do not represent this control as enabled.

### F-02 — Eleven RLS-enabled tables have no policies
Supabase advisor reports 11 tables with RLS enabled but no policies. Catalog review indicates ten are in `private` and have no grants to `anon` or `authenticated`; the remaining `public.user_block_cooldowns` also showed no grants to those roles. This appears intentionally deny-by-default rather than an immediate exposure, but must be verified against every function/trigger path and rechecked after grants or schema exposure changes. Do not add broad policies merely to silence the advisor.

### F-03 — Private schema grants and SECURITY DEFINER review
The `private` schema is not listed as Data API exposed, and `anon` lacks schema USAGE. `authenticated` does have schema USAGE and EXECUTE on selected private SECURITY DEFINER routines. Inspected routines include explicit actor/Owner/MFA or resource-membership checks and use an empty search_path. Continue reviewing each callable routine and its public invoker wrapper; do not revoke grants blindly because legitimate wrappers may depend on them.

### F-04 — Storage coverage is incomplete for full profile media
Only `ai-inputs` and `home-feed` buckets were returned by the catalog query. No profile-avatar or cover-photo bucket was present in this snapshot. If profile/cover uploads are in scope, design private storage, ownership rules, MIME/size validation, and deletion/retention behavior before implementing.

### F-05 — Backup and restore evidence not established
This read-only audit did not verify backup schedule, retention, point-in-time recovery eligibility, or a successful restore test. Record these separately before declaring disaster recovery ready.

### F-06 — Release and UI verification remain separate
This audit does not certify browser/mobile behavior, complete E2E coverage, or Cloudflare Worker/Pages runtime configuration. Those require separate CI, preview, and manual mobile checks.

## Required next actions (priority order)
1. Review every exposed `public` table's RLS policy semantics, especially cross-user ownership, friendship/messaging membership, and role escalation.
2. Review all callable RPC wrappers and their private SECURITY DEFINER implementations, including execute grants, auth checks, safe search_path, and input validation.
3. Verify Storage policies with positive and negative tests for two distinct users.
4. Confirm privileged account MFA enforcement and recovery controls without changing the approved ordinary-user login flow.
5. Verify backup configuration and perform a restore test in a safe environment.
6. Add avatar/cover storage only after defining private-by-default policies and migration tests.
7. Run full CI, security checks, regression tests, and mobile visual checks before any production release.

## Limitations
- Read-only catalog and advisor inspection only; no exploit/penetration test was performed.
- No production configuration, schema, policy, or data was modified.
- Advisor warnings are signals to investigate, not proof of exposure.
- This document is an engineering baseline, not a legal opinion or a guarantee of security.
