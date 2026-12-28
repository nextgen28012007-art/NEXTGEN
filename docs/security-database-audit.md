# NEXTGEN Security & Database Audit — 2026-12-28

## Scope
This is a read-only inspection of the live NEXTGEN Supabase project and the GitHub feature branch. No live database settings, policies, grants, migrations, or deployments were changed.

## Live project baseline
- Supabase project: `NEXTGEN` (`pmxplsuezcyxcvypvkmt`), region `ap-southeast-1`.
- PostgreSQL: `17.12.0.010`.
- All 34 public tables have RLS enabled.
- All 8 private-schema tables have RLS enabled.
- No table grants to `anon` or `authenticated` were found on the 8 private-schema tables.
- The `private` schema is not part of the exposed Data API schemas; the live Data API configuration previously showed `public` and `extensions`.
- Four public tables have an `anon` table-level grant: `education_classes`, `home_feed_comments`, `home_feed_likes`, and `home_feed_posts`. Each has RLS enabled. The Home Feed post/comment/like policies currently allow anonymous SELECT with a true predicate, and the posts table has no audience field. Therefore Home Feed content is public-read today; do not present it as friends-only or private until audience controls are implemented.
- The existing Messaging directory RPC did not honor `user_privacy_preferences.profile_discoverable`, even though that preference defaults to false. The staged security migration now applies a default-deny filter: only users with an explicit `profile_discoverable = true` preference are returned in new-user search. Existing conversations remain unaffected.
- The `home-feed` Storage bucket is public, limited to 1 MiB, and permits JPEG, PNG, and WebP. Public bucket visibility means its objects can be read without signing in; keep only intentionally public media there.
- Password encryption reports `scram-sha-256`; PostgreSQL `row_security` is on.

## Advisor findings
1. **Leaked password protection disabled** — warning. This is an Auth dashboard/plan capability, not a database policy. The project owner previously reported that this control is unavailable on the current Free plan. Recheck plan availability before enabling.
2. **Three authenticated SECURITY DEFINER RPCs** — warning:
   - `public.create_direct_conversation(uuid)`
   - `public.list_direct_conversations()`
   - `public.search_direct_message_users(text)`

   Manual review found an empty `search_path`, no `anon` execution, and explicit `auth.uid()` checks or member scoping. The create RPC rejects self-conversations and uses an advisory lock for pair creation. These are intentionally client-callable RPCs, so the Advisor warning should be tracked as a documented exception rather than blindly revoking execution or breaking Messaging.
3. **Eight private tables have RLS but no policies** — informational. These are in the non-exposed `private` schema and client roles have no table grants. This is intentional defense-in-depth for server-owned role, permission, audit, rate-limit and workspace data; do not add broad client policies merely to silence the informational notice.
4. **Three unindexed foreign keys** — informational performance findings: `direct_messages.sender_id`, `education_classes.created_by`, and `home_feed_comments.user_id`. Review workload and existing indexes before adding more indexes.
5. **Unused indexes** — informational only; do not drop them without representative production query statistics.

## Existing controls verified
- All 42 application tables across `public` and `private` have RLS enabled.
- The Owner snapshot helper checks the signed-in user, active Owner role, and verified MFA assurance (`aal2`).
- Private schema helper functions use an empty `search_path` and client execution is denied to `anon`.
- Storage currently has one bucket, `home-feed`, with an owner-folder upload/delete policy and public read policy.
- Existing user Security page supports password update, TOTP authenticator enrollment/removal, and global sign-out.

## Important limitations / risks to address
- Supabase's built-in TOTP factor uses a 6-digit authenticator code in the current UI. This is separate from the project's 8-digit email OTP. The TOTP digit count is not configurable through the current Supabase Auth TOTP flow; do not label it as an 8-digit MFA code.
- The current user activity table is user-writable for a constrained set of action codes. Treat it as account activity, not as a tamper-proof security audit trail. The Owner audit trail comes from `private.audit_logs`.
- Supabase session lifetime / inactivity / single-session controls are plan-dependent (the current docs describe those controls as Pro and above). The current browser Security page can globally sign out sessions, but it does not provide a complete cross-device session inventory.
- The live Supabase migration history contains substantially more entries than the migration SQL files currently present in the repository branch. Reconcile and archive the missing migration source files before any large schema rollout; do not attempt a blind baseline or reset.
- The Messaging RPCs intentionally use SECURITY DEFINER and remain under manual review. Any refactor must preserve two-member authorization and realtime messaging behavior.

## Security Center implementation in this branch
- Separate Owner-only pages: Overview, Database Health, Access Control, Audit Logs.
- A staged read-only diagnostics migration adds `private.owner_security_snapshot()` and a `public.owner_security_snapshot()` SECURITY INVOKER wrapper. The private helper requires active Owner + AAL2, has an empty `search_path`, and returns curated catalog metrics, Storage bucket metadata, and the latest 50 audit events without audit metadata.
- The UI calls only the wrapper and does not contain a service-role or secret key.
- The migration has **not** been applied to live Supabase. The pages will show an unavailable/denied message until the Owner reviews and applies it.
- The migration file was staged using the repository's existing timestamp naming convention because the Supabase CLI is not installed in the available workspace. Validate it with the Supabase CLI and on a non-production database before approval/application.
- Automated checks cover page routing/navigation, migration security assertions, and absence of privileged keys. They do not replace real authenticated Owner/AAL2 verification.

## Release gates
1. Validate the staged SQL with the current Supabase CLI and on a non-production database.
2. Review the new SECURITY DEFINER helper and its wrapper, plus the three Messaging RPC exceptions.
3. Run Owner-only and non-Owner/AAL1/AAL2 integration tests.
4. Confirm the public-read table and Storage policies match intended visibility.
5. Reconcile repository migration history with the live project before applying any additional schema changes.
6. Obtain explicit Owner approval before applying the migration, merging the PR, or deploying.
