# NEXTGEN — Current Implementation Status

Updated 21 December 2026. This document supersedes the historical snapshots previously appended below.

## Live infrastructure
- Supabase project `pmxplsuezcyxcvypvkmt` is ACTIVE_HEALTHY on PostgreSQL 17.
- 37 migrations are recorded in Supabase.
- 27 public tables and 8 private tables have RLS enabled.
- Supabase Auth currently has one Auth user and zero active platform role assignments. No `public.profiles` relation is present in the live schema, so a profile row must not be claimed. The historical Owner bootstrap audit event refers to a different Auth user. Owner access is intentionally blocked until the intended account is confirmed and securely bootstrapped.
- Security Advisor has one WARN: leaked-password protection is disabled. Eight INFO notices concern private-schema tables that intentionally have RLS enabled without direct client policies; the private schema is not exposed.
- `nextgen-ai-chat` Edge Function is ACTIVE at version 8 with JWT verification. Deployed source SHA: `63c1ebe57a042de9d8f45c1448abe767b89169ecbbdaa611896d2d38290d6e2a`.
- No Storage buckets are configured.

## Verified database workflows
- User-scoped profile, workspace, notifications, privacy, account activity, module data and AI conversation tables are protected by RLS.
- AI requests are rate-limited to 10 per account per minute.
- Payment requests use database-derived user identity and constrained insert privileges.
- Users may cancel only their own unreviewed payment request; they cannot set a payment to paid.
- Owner/MFA RPC verifies payment requests and activates subscriptions; same-plan renewals preserve remaining time.
- Community author labels are derived from the user's own profile.
- Payment status changes and account-request review status changes generate private in-app notices. Both triggers were verified with temporary tests and all test rows were removed. The `user_notifications` table is enabled in the `supabase_realtime` publication, and the User Panel subscribes to per-user INSERT events for live inbox updates.
- Rollback-only tests verified the above workflows and removed all temporary data afterward.

## Current release branch
PR #5: https://github.com/nextgen28012007-art/NEXTGEN/pull/5

- Integrates dashboard polish previously developed in PR #4.
- Removes illustrative dashboard metrics and hard-coded personal account labels.
- Updates User Panel subscription display from Supabase rather than a static “Free” label.
- Improves payment form, payment history, cancellation and network error handling.
- Browser tests now exercise real Supabase payment submission/cancellation rather than mocking the payment REST API.
- Added mobile-width dashboard checks and navigation/status assertions.
- Edge Function Deno type check run #38 passed for commit `1124323e4959f3cbe340c4c1cea65a2e1e43bd9e`. Browser E2E run #282 (GitHub Actions run ID `50640501391`) completed with 8 passed and 17 failed. All 17 failures stopped at authentication because Supabase Auth returned HTTP 400 `Invalid login credentials`; authenticated feature flows were not reached. Live Auth inspection confirms one confirmed, unbanned Auth user exists and had a successful sign-in recorded previously. The GitHub Actions secret values are not readable through the connected GitHub integration, so the configured email/password pair cannot be corrected from this session. The owner must update `NEXTGEN_E2E_EMAIL` to the confirmed test account and `NEXTGEN_E2E_PASSWORD` to its current password in repository Actions secrets. The Playwright report is artifact `17371774487`. No E2E pass is claimed.

## Global visual theme
- Added a shared winter-blue theme stylesheet and linked it from all 27 HTML pages.
- All pages use a consistent deep-blue palette, blue focus/accent treatment, and two subtle animated snowfall layers.
- Snow overlays ignore pointer events and respect `prefers-reduced-motion` so controls remain usable and motion-sensitive users receive a reduced effect.

## Route audit
27 HTML pages were scanned for relative local asset/page targets; no missing internal `href` or `src` paths were found.

## Release blockers
1. Confirm the correct existing Auth user for the Owner role; no Owner assignment currently exists.
2. Enroll Owner authenticator MFA and test Owner-only functions.
3. Create/use a dedicated, valid Supabase E2E test account and update GitHub Actions secrets `NEXTGEN_E2E_EMAIL` and `NEXTGEN_E2E_PASSWORD`; the last authenticated run was rejected by Supabase Auth. Never paste these secrets into chat or logs.
4. Check Supabase plan and enable leaked-password protection under Authentication → Sign In / Providers → Email if the project is on Pro or above; Supabase documents this feature as Pro+ only. On Free, strengthen minimum password length/requirements instead.
5. Configure and live-test OpenAI primary and Gemini fallback secrets in Supabase Edge Function settings.
6. Create additional test accounts to verify Super Admin, Admin, business-scoped Moderator and ordinary-user isolation.
7. Confirm production Cloudflare Pages domain/deployment and security headers; Worker and Pages deployments are separate.
8. Complete accessibility, mobile, backup/restore, dependency and final production smoke tests.

## Known incomplete features
- No official merchant API or automatic bKash/Nagad/Rocket transaction verification.
- AI image analysis and file attachments are not implemented; live AI provider secrets are unverified.
- Education live classes, teacher uploads and certificates are not implemented.
- In-app notifications are now generated for payment status and account-request review changes. Email/push delivery and scheduled subscription-expiry notices remain incomplete. The Realtime client subscription is awaiting browser E2E confirmation.
- Help Centre FAQ articles and search/filter are implemented; support ticket submission and tracking remain incomplete.
- Automated account deletion/deactivation processing remains incomplete.
- Some advanced Tools/module items remain previews and must not be represented as completed.

A zero-bug guarantee is impossible. Release readiness means all known issues are fixed, critical workflows are tested, security gates pass and remaining limitations are disclosed.
