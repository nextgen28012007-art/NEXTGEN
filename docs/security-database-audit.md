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

## Latest live recheck — 2026-12-28 13:40 UTC

A fresh read-only Supabase Advisor and catalog check was completed after the branch review:

- Private schema: all 8 tables still have RLS enabled, 0 policies, and **0 table grants** to either `anon` or `authenticated`. This is intentional default-deny isolation; do not add policies just to silence the informational Advisor notice.
- Public SECURITY DEFINER functions: the 3 Messaging RPCs are executable by `authenticated`, not by `anon`; all 3 have `search_path = ''` and contain caller identity checks or member scoping. The Home Feed author-label trigger function is not executable by either client role. Keep the 3 RPCs as documented exceptions until a tested private-helper/wrapper refactor preserves the existing API and Messaging behavior.
- Performance Advisor still reports 3 unindexed foreign keys: `direct_messages.sender_id`, `education_classes.created_by`, and `home_feed_comments.user_id`. The repository's staged Messaging index migration includes a sender index, but it has not been applied to the live project; the other two indexes need workload review and a separately validated migration.
- Performance Advisor also reports 29 unused indexes. No indexes were dropped; low traffic and recent schema changes can make usage statistics incomplete.
- Leaked Password Protection remains disabled. The project owner previously reported this setting is unavailable on the current Free plan; treat it as a plan limitation, not a control that this repository can enable.
- Owner Security Center CI: 5/5 static/browser checks passed in run [52302360023](https://github.com/nextgen28012007-art/NEXTGEN/actions/runs/52302360023). This does not validate the staged migration against a disposable database or prove live Owner/AAL2 access.
- Friends branch Browser E2E on the latest commit: 30 passed, 1 skipped; Friends-specific suite 5/5 passed in run [52306900945](https://github.com/nextgen28012007-art/NEXTGEN/actions/runs/52306900945). The skipped test is the two-account Messaging Realtime/privacy test because dedicated A/B/C account secrets are not configured.

No database DDL, Auth settings, Cloudflare settings, merge, or deployment was changed during this recheck. Cloudflare WAF and rate-limit rules still require verification in the Cloudflare dashboard and against the production hostname. The current environment does not have the Supabase CLI installed; an attempted `npx supabase@latest` bootstrap timed out, so no new SQL migration was generated or claimed as validated.

## Auth session, rate-limit, and Cloudflare edge review — 2026-12-28

### Application session handling
- The shared sign-in client uses PKCE, persists the browser session, enables automatic token refresh, and checks MFA assurance before completing sign-in.
- A security hardening change now verifies a restored local session with Supabase Auth `getUser()` before automatically redirecting into NEXTGEN. `getSession()` alone reads locally persisted state; server-side verification is required to detect sessions that have been revoked.
- This is an application-side verification improvement, not a substitute for server-side session expiry controls. Sensitive database actions must continue to enforce authorization through RLS/RPC checks.
- Supabase's current documentation says time-boxed sessions, inactivity timeout, and single-session enforcement are Pro-plan-and-up features. These cannot be enabled on the project's current Free plan. Existing global sign-out remains available in the app's Security page.
- The current project-specific Auth session settings were not readable through the connected project database tools. Do not claim a configured JWT lifetime or timeout without dashboard/Management API evidence.

### Auth rate limits
- Supabase Auth applies built-in endpoint limits. Current documented defaults include per-IP limits for signup/recovery/resend and password/token operations, plus per-user email send intervals. Failed password sign-ins count toward the token endpoint limit.
- The exact live project overrides were not readable from the available tools. Verify them in Supabase Dashboard → Authentication → Rate Limits or through the Supabase Management API before claiming the live values.
- NEXTGEN's browser signs in directly against the Supabase Auth host (`pmxplsuezcyxcvypvkmt.supabase.co`). A Cloudflare rate-limit rule on the Pages hostname alone would not rate-limit those direct Auth requests. Do not add a misleading rule that only limits page loads.
- Lowering Supabase Auth limits requires the project Auth configuration/dashboard or Management API. No project setting was changed.

### Cloudflare WAF and rate limiting
- Cloudflare documents the Free Managed Ruleset as available on Free plans and deployed by default. The active zone's dashboard state and Security Events for NEXTGEN were not accessible through the connected tools, so deployment and effectiveness remain unverified.
- Cloudflare's Free plan supports one custom rate-limiting rule with restricted matching fields (including path), IP-based counting, and limited period/action options. The active NEXTGEN zone rule state was not accessible.
- The Pages domain and Supabase Auth hostname are separate zones; a Pages-zone rule cannot be represented as protection for direct Supabase Auth traffic.
- No Cloudflare rules were created, changed, or deployed. A dashboard owner must confirm the zone, managed ruleset status, existing rule count, and security events before an edge configuration can be marked verified.

### Automated checks
- The prior dedicated Security Center CI runs failed 1 of 7 checks because the XSS test expected an incorrect literal escape sequence. The application already escaped all five HTML-sensitive characters; the test was corrected to assert the actual entities.
- A regression assertion was added for PKCE, automatic token refresh, server-side restored-session verification, and MFA challenge/verification flow.
- The latest commits have been pushed to this PR branch. A new completed CI result has not yet been returned by the connected GitHub workflow query; therefore these new tests remain pending CI confirmation.

### Latest automated verification — 2026-12-28 13:47 UTC
- Security Database E2E PR run [52308053766](https://github.com/nextgen28012007-art/NEXTGEN/actions/runs/52308053766) completed successfully: **8 passed, 0 failed**.
- Covered Owner Security Center navigation/pages, source navigation, MFA-gated Owner diagnostics migration assertions, privacy discoverability copy, privileged-key absence, safe user-generated content rendering, restored-session server validation/MFA flow, and baseline Pages headers/CSP report-only.
- This workflow is static-site/browser regression coverage. It does not execute the staged SQL against a disposable database, authenticate as Owner/AAL2 against live Supabase, inspect Cloudflare Dashboard rules, or read live Auth rate-limit overrides.
- Direct outbound DNS/network access was unavailable in the current execution environment, so production-host header probes could not be completed. No inference about live WAF activation or edge-rule behavior is made.

### Plan and configuration boundary confirmed — 2026-12-28
- Supabase organization lookup confirms the NEXTGEN organization is on the **Free** tier.
- Current Supabase documentation states that time-boxed session lifetime, inactivity timeout, and single-session-per-user controls are Pro and above. The project cannot enable those dashboard controls while it remains on Free.
- Supabase Auth rate limits are configurable in Authentication → Rate Limits or through the Management API. Reading the live overrides through the Management API requires a Supabase personal access token; the connected Supabase database tools do not expose the Auth config endpoint. No access token was requested or stored, and no Auth rate-limit settings were changed.
- Supabase documents default per-IP limits for sign-in/sign-up/recovery/resend/OTP and token/refresh flows, as well as project-wide email quotas. Those defaults are platform documentation, not proof of the exact NEXTGEN project overrides.
- Official references: [Supabase Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits), [Change Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits/change), [Supabase user sessions](https://supabase.com/docs/guides/auth/sessions).
- Cloudflare documentation confirms Free plan access to the Free Managed Ruleset (deployed by default), up to five custom rules, and one rate-limiting rule. The live zone's deployment state and rule contents remain unverified because no Cloudflare dashboard/API connection is available in this workspace. No rules were added or changed.
- Official references: [Cloudflare WAF overview and plan matrix](https://developers.cloudflare.com/waf/), [Free Managed Ruleset availability](https://developers.cloudflare.com/waf/get-started/), [Cloudflare custom rules limits](https://developers.cloudflare.com/waf/custom-rules/).
