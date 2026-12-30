# NEXTGEN User Panel — Production Readiness Gate

Updated: 2026-12-30
Target: approved ordinary User Panel only.

This checklist is a release gate, not a claim that production is ready. A checked item must have direct evidence from the target production environment.

## Current verified state

- Development branch: `build/new-user-panel-from-architecture`.
- PR #45 is open and draft; it is not merged.
- Supabase project is reported `ACTIVE_HEALTHY`.
- CI run #537 was queued/in progress at the time of this update.
- Nine new migrations have passed a transaction-wrapped SQL dry-run and were rolled back. They are not applied to production.
- Only `nextgen-ai-chat` was present in the deployed Edge Function inventory at last inspection.
- Security Advisor reports `auth_leaked_password_protection` as a warning.
- No production deployment is authorized by this checklist.

## Required gates before release

### 1. Scope and source review
- [ ] Confirm only the approved User Panel is included.
- [ ] Keep Admin, Owner, Super Admin and Moderator interfaces/routes excluded.
- [ ] Keep Subscription & Payment excluded/deferred.
- [ ] Review all 83 PR files and confirm no unintended legacy-file changes.
- [ ] Resolve all review comments and stale implementation documentation.

### 2. CI and browser verification
- [ ] Latest CI for the final PR head completes successfully.
- [ ] Run the complete Playwright suite against a production-like preview.
- [ ] Verify registration, 8-digit email OTP, sign-in, recovery and TOTP step-up using real test accounts.
- [ ] Verify profile visibility, friend relationships, messaging, notifications, feed, Community, Business, Education and Designer flows.
- [ ] Verify mobile layout, keyboard navigation, error states, loading states and session expiry.
- [ ] Confirm no browser console errors, failed network calls or exposed secrets.

### 3. Database safety
- [ ] Take and verify a recoverable database backup/snapshot.
- [ ] Review each new migration against the actual production schema and migration history.
- [ ] Apply migrations in dependency order in a controlled release window.
- [ ] Verify RLS, grants, indexes, constraints and SECURITY DEFINER function ownership/search_path.
- [ ] Run post-migration smoke queries and access-control tests.
- [ ] Document rollback/forward-fix steps. Do not assume DDL rollback alone restores data.

### 4. Supabase Auth and security
- [ ] Confirm Site URL and every allowed redirect URL use the intended production hostname.
- [ ] Verify email provider, sender/domain, OTP delivery, recovery links and rate limits.
- [ ] Verify TOTP enrollment, challenge, recovery and AAL2 enforcement.
- [ ] Resolve or formally accept the Leaked Password Protection warning based on available plan capability.
- [ ] Review all Security Advisor errors/warnings and document accepted exceptions.

### 5. Edge Functions and secrets
- [ ] Deploy Education question generator only after configuring `OPENAI_API_KEY` and confirming usage limits.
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

## Known configuration blockers at last inspection

- GitHub Actions Secrets required for Designer cleanup: `NEXTGEN_SUPABASE_URL`, `NEXTGEN_SUPABASE_ANON_KEY`, `DESIGN_CLEANUP_SECRET`.
- Supabase Function Secrets required: `DESIGN_CLEANUP_SECRET`; Education AI requires `OPENAI_API_KEY`.
- Supabase leaked-password protection is currently reported disabled.
- New branch migrations remain unapplied.
- Education and Designer cleanup functions were not present in the deployed function inventory at last inspection.

## Release authority

Preparing code, documentation and CI does not authorize production database mutation, PR merge or production deployment. Each remains gated on explicit Owner approval.
