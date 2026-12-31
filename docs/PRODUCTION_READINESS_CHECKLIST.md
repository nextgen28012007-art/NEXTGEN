# NEXTGEN User Panel — Production Readiness Gate

Updated: 2026-12-31
Target: approved ordinary User Panel only.

This checklist is a release gate, not a claim that production is ready. A checked item must have direct evidence from the target production environment.

## Current verified state (2026-12-31)

- Development branch: `build/new-user-panel-from-architecture`.
- PR #45 is open and draft; it is not merged.
- PR #45 contains 82 added files; the inspected file list shows no modified or deleted legacy files.
- Current PR head: `5e7d045a03fe18d1ae7d52a7f28085fc869f53e2`.
- GitHub Actions run #543 for that exact head completed successfully: https://github.com/nextgen28012007-art/NEXTGEN/actions/runs/52737420445
- The CI job ran JavaScript syntax checks and Playwright against a local static HTTP server. It does not establish live Supabase authentication, database/RLS, Storage, Edge Function, or production-host runtime correctness.
- Supabase project is `ACTIVE_HEALTHY` (PostgreSQL 17).
- Production migration history currently ends at the existing 2026-12-28 migrations. The nine User Panel migrations on PR #45 are not recorded as applied.
- A read-only preflight confirmed the base tables referenced by the nine migrations exist in production.
- A read-only preflight confirmed `private.require_aal2_if_enrolled()` and `private.user_mfa_access_allowed()` do not yet exist in production; the account/MFA migration must create them before dependent later migrations run.
- Only `nextgen-ai-chat` is currently present in the deployed Edge Function inventory.
- Security Advisor reports `auth_leaked_password_protection` as a warning.
- No recoverable backup has been verified in this work session.
- No production deployment is authorized by this checklist.

## Required gates before release

### 1. Scope and source review
- [ ] Confirm only the approved User Panel is included.
- [ ] Keep Admin, Owner, Super Admin and Moderator interfaces/routes excluded.
- [ ] Keep Subscription & Payment excluded/deferred.
- [x] Review the PR file list: all 82 changed files are additions; no existing legacy file is modified or deleted in this PR.
- [ ] Resolve all review comments and stale implementation documentation.

### 2. CI and browser verification
- [x] Latest CI for current PR head completes successfully (run #543).
- [ ] Add/run production-like browser tests with real test accounts and Supabase test credentials.
- [ ] Verify registration, 8-digit email OTP, sign-in, recovery and TOTP step-up using real test accounts.
- [ ] Verify profile visibility, friend relationships, messaging, notifications, feed, Community, Business, Education and Designer flows.
- [ ] Verify mobile layout, keyboard navigation, error states, loading states and session expiry.
- [ ] Confirm no browser console errors, failed network calls or exposed secrets.

### 3. Database safety
- [ ] Take and verify a recoverable database backup/snapshot, including a separate plan for Storage objects and Auth/configuration not included in a plain database dump.
- [x] Confirm the nine branch migrations are not applied to production and the required base tables exist.
- [ ] Review each new migration against the actual production schema and migration history.
- [ ] Review function dependencies and apply migrations in dependency order in a controlled release window.
- [ ] Verify RLS, grants, indexes, constraints and SECURITY DEFINER function ownership/search_path.
- [ ] Run post-migration smoke queries and access-control tests.
- [ ] Document rollback/forward-fix steps. Do not assume DDL rollback alone restores data.

### 4. Supabase Auth and security
- [ ] Confirm Site URL and every allowed redirect URL use the intended production hostname.
- [ ] Verify email provider, sender/domain, OTP delivery, recovery links and rate limits.
- [ ] Verify TOTP enrollment, challenge, recovery and AAL2 enforcement after the migration is applied in an approved test environment.
- [ ] Resolve or formally accept the Leaked Password Protection warning based on available plan capability.
- [ ] Review all Security Advisor errors/warnings and document accepted exceptions.

### 5. Edge Functions and secrets
- [ ] Deploy Education question generator only after configuring `OPENAI_API_KEY` and confirming provider usage limits/billing.
- [ ] Deploy Designer cleanup only after configuring the same strong `DESIGN_CLEANUP_SECRET` in Supabase Function Secrets and GitHub Actions Secrets.
- [ ] Deploy Designer cleanup with JWT verification disabled only because the function performs its own dedicated-secret authentication.
- [ ] Run authenticated and unauthenticated tests for both functions.
- [ ] Confirm cleanup handles partial failures, retries and more than 100 expired projects safely.
- [ ] Never put service-role keys or provider secrets in browser code, repository files or chat.

### 6. Storage and privacy
- [ ] Verify private bucket policies and owner-scoped object access.
- [ ] Test signed URL expiry and unauthorized object access.
- [ ] Test Designer 48-hour expiry against project records and all linked assets.
- [ ] Confirm failed Storage deletion preserves the corresponding project record.
- [ ] Confirm temporary design exports are delivered to the user's device and not retained in Supabase.

### 7. Hosting, domain and observability
- [ ] Confirm the intended Cloudflare Pages project, production branch, build output and deployment commit.
- [ ] Verify production hostname, HTTPS, redirects, cache behavior and SPA/static route fallback.
- [ ] Verify CSP and other security headers against actual app dependencies; do not enable a breaking policy without report/testing.
- [ ] Verify error monitoring, function logs, database monitoring and alert ownership.
- [ ] Confirm no maintenance mode, preview-only URLs or debug settings remain.

### 8. Release and rollback
- [ ] Owner approves final PR review and merge.
- [ ] Owner separately approves production deployment.
- [ ] Deploy to preview/staging first and complete smoke tests.
- [ ] Deploy production, verify the exact deployed commit and run smoke tests.
- [ ] Keep a rollback plan and monitor errors, Auth, database and function health after release.

## Known configuration blockers

- GitHub Actions Secrets required for Designer cleanup: `NEXTGEN_SUPABASE_URL`, `NEXTGEN_SUPABASE_ANON_KEY`, `DESIGN_CLEANUP_SECRET`.
- Supabase Function Secret required for Designer cleanup: `DESIGN_CLEANUP_SECRET`.
- Education AI requires `OPENAI_API_KEY`; provider usage may incur external charges, so do not enable it without a budget/usage limit.
- Supabase leaked-password protection is currently reported disabled.
- Nine new branch migrations remain unapplied.
- Education and Designer cleanup functions are not present in the deployed function inventory.
- No secret values are requested or stored in this checklist.

## Release authority

Preparing code, documentation and CI does not authorize production database mutation, PR merge or production deployment. Each remains gated on explicit Owner approval.
