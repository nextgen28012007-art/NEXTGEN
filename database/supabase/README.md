# Supabase SQL source of truth

The active NEXTGEN database is Supabase PostgreSQL. Production currently records 35 migrations.

## Applied migration versions

The following new migration files correspond to the exact versions recorded in the live project's `supabase_migrations.schema_migrations` table:

- `20261220134226_ai_chat_per_account_rate_limit.sql`
- `20261220134240_consolidate_workspace_and_account_request_rls.sql`
- `20261220134247_allow_user_cancel_unreviewed_payment_request.sql`
- `20261220134309_grant_safe_payment_request_submission.sql`
- `20261220134441_manual_payment_review_and_subscription_lifecycle.sql`
- `20261220134459_derive_community_author_label_from_profile.sql`
- `20261220141010_add_payment_review_foreign_key_indexes.sql`

These are already applied to the production project. Do not manually re-run them against production.

## Earlier applied SQL snapshots

Some older files in this folder use a date-only filename because they were originally applied as one-time SQL snapshots. They are not a reliable standalone migration sequence. The live database migration history is authoritative.

In particular, the following files describe historical one-time changes and must not be replayed on top of the current schema:
- `20261220_community_moderation_queue.sql`
- `20261220_privileged_mfa_and_moderator_scope.sql`
- `20261220_private_definer_rpc_wrappers.sql`

The current production state keeps privileged implementations in the private schema and exposes narrow SECURITY INVOKER wrappers. Replaying an older public SECURITY DEFINER snapshot could undo that hardening.

For a fresh environment, reconstruct the schema from the reviewed migration history and current schema definitions; do not execute every SQL file in lexical order. Use a staging Supabase project and verify each migration before production.
