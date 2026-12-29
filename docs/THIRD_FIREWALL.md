# NEXTGEN Third Firewall — database privilege isolation

> **DATED SECURITY CHANGE NOTE.** Treat this as a migration proposal/status note, not proof that the migration is applied or production is protected. Verify current migration history and live grants before relying on it. Current acceptance must cover ordinary User Panel users and approved Business workspace membership. Admin/Owner/Super Admin/Admin/Moderator UI flows are deferred and must not be added to satisfy this document.

## Purpose

The third firewall is the database privilege boundary. It complements (and does not replace) the Cloudflare edge layer and the application/backend enforcement layer.

It is defense in depth, not an “unhackable” guarantee.

## Changes in this layer

The migration `20261225094500_third_firewall_restrict_extension_stats_and_future_grants.sql`:

1. Revokes client-role access (`PUBLIC`, `anon`, and `authenticated`) to the `extensions.pg_stat_statements` and `extensions.pg_stat_statements_info` views. These views can expose SQL text and database operational metadata and are not required by the NEXTGEN browser app.
2. Revokes direct client execution of the underlying `pg_stat_statements(boolean)` and `pg_stat_statements_info()` functions.
3. Reasserts least-privilege defaults for future objects created by the `postgres` migration role: no automatic table/sequence access for client roles, and removes PostgreSQL's global default `PUBLIC EXECUTE` on future functions. New browser-facing tables/RPCs must explicitly grant the minimum required access and include matching RLS/policy tests.
4. Includes migration-time assertions. The migration aborts if any of the audited statistics view/function privileges remain available to client roles.

## Compatibility and safety

- Existing NEXTGEN application tables and their RLS policies are not changed.
- Existing public RPC grants are not changed by this migration.
- Existing private-schema functions and role checks are not changed.
- The extension schema itself remains available; only the two statistics views and their underlying functions are restricted.
- The migration is designed for the current Supabase project, where the two statistics views/functions were confirmed to grant access through PUBLIC.
- The migration has **not** been applied to the production database as part of this pull request. Apply only after review and backup/rollback planning.
- Any future migration that creates a public table or RPC must explicitly grant only required privileges and test access as anon/authenticated.

## Verification required after applying

Run read-only checks and confirm all return false:

```sql
select
  has_table_privilege('anon', 'extensions.pg_stat_statements', 'SELECT') as anon_stats_view,
  has_table_privilege('authenticated', 'extensions.pg_stat_statements', 'SELECT') as authenticated_stats_view,
  has_table_privilege('anon', 'extensions.pg_stat_statements_info', 'SELECT') as anon_stats_info,
  has_table_privilege('authenticated', 'extensions.pg_stat_statements_info', 'SELECT') as authenticated_stats_info,
  has_function_privilege('anon', 'extensions.pg_stat_statements(boolean)', 'EXECUTE') as anon_stats_function,
  has_function_privilege('authenticated', 'extensions.pg_stat_statements(boolean)', 'EXECUTE') as authenticated_stats_function,
  has_function_privilege('anon', 'extensions.pg_stat_statements_info()', 'EXECUTE') as anon_info_function,
  has_function_privilege('authenticated', 'extensions.pg_stat_statements_info()', 'EXECUTE') as authenticated_info_function;
```

Also verify:
- Public tables still have RLS enabled and intended policies.
- Ordinary User Panel authentication and approved Business workspace membership/tenant-isolation flows still work with separate test accounts. Do not create deferred Admin/Owner/Super Admin/Admin/Moderator UI flows for this check.
- The existing AI, payment, education, business, and community flows pass their regression tests.
- The Cloudflare Worker/WAF and production response headers are checked independently; repository SQL cannot enable Cloudflare dashboard controls.

## Explicitly out of scope

No production database changes, merge, or deployment are performed by this branch. Cloudflare WAF settings, Auth rate limits, MFA enrollment coverage, and CSP enforcement require separate verification.
