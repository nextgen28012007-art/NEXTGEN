# NEXTGEN — Release Readiness (20 December 2026)

This is the current release record. It supersedes older status snapshots in this repository.

## Current production database

- Supabase project: `pmxplsuezcyxcvypvkmt`; PostgreSQL 17; ACTIVE_HEALTHY.
- Migration history: 35 recorded migrations.
- Tables: 27 public + 8 private; RLS enabled on all 35.
- Auth: one user/profile; zero active platform role assignments. The old `platform.owner_bootstrapped` audit event targets a different Auth user. No Owner access has been silently restored.
- Security Advisor: one WARN remains — leaked-password protection is disabled. Eight INFO notices refer to private-schema tables that intentionally have RLS enabled without direct client policies.
- Edge Function `nextgen-ai-chat`: ACTIVE, version 8, JWT verification enabled; deployed source SHA `63c1ebe57a042de9d8f45c1448abe767b89169ecbbdaa611896d2d38290d6e2a`.
- No Storage buckets exist; AI file upload/image analysis is not connected.

## Production database changes applied and verified

The following are recorded in Supabase migration history and have been applied:

- Per-account AI rate limit: 10 requests per minute; a rollback-only test allowed ten and blocked the eleventh.
- RLS policy consolidation for Business, Community Reports and Account Requests; the previous overlapping policy warnings are cleared.
- User cancellation of own unreviewed payment requests.
- Narrow INSERT grants for payment requests. The client no longer supplies `user_id`; the database derives it from `auth.uid()`.
- Owner/MFA-gated payment review and subscription lifecycle, including paid activation and same-plan renewal time preservation.
- Community author-label trigger derives the displayed author from the authenticated user's profile.
- Payment status and account-request review triggers now create in-app notifications when the user's in-app preference is enabled (default true). Temporary tests verified both triggers and cleaned up all test rows. `user_notifications` is in the `supabase_realtime` publication, and the User Panel now subscribes to user-filtered INSERT events; browser verification is pending.

Rollback-only tests also verified:
- Authenticated users can submit and cancel their own payment requests.
- Users cannot mark their own requests as paid.
- Owner + AAL2 can approve requests and activate subscriptions.
- Same-plan renewal extends the existing expiry and leaves exactly one active subscription.
- AAL1 users cannot access the Owner payment queue.
- Community post author labels cannot be spoofed.
- Temporary test rows and temporary role grants were rolled back.

## Current code under review

PR #5: https://github.com/nextgen28012007-art/NEXTGEN/pull/5

- Combines the dashboard polish from PR #4 with payment review/subscription work.
- Cleans the User Panel dashboard, removes static plan claims and loads the current subscription from Supabase.
- Fixes payment submission identity and cancellation handling.
- Uses real Supabase payment submission/cancellation in browser E2E rather than mocking the payment REST API.
- Adds mobile-width dashboard checks and honest status/authorization assertions.
- Edge Function Deno type check run #33 passed for the current branch update.
- Browser E2E run #277 is in progress and includes the Help Center FAQ search/filter test; no browser pass is claimed. The earlier authenticated sign-in test failed because Supabase Auth rejected the configured CI credentials (HTTP 400, invalid credentials). The workflow now clears the password field before failure snapshots and excludes error-context files from uploaded artifacts.

## UI and route audit

- 27 HTML pages were scanned for relative local `href` and `src` targets; zero missing internal paths were found.
- Root dashboard no longer shows fake activity metrics or a hard-coded personal name.
- Owner/Admin navigation is kept separate from the general User Panel.
- Help Center now contains searchable FAQ articles and topic filters, with Playwright coverage. Support ticket tracking is still unavailable.
- Payment plan exploration routes to the real Subscription Management page.

## Remaining release blockers

1. **Owner identity:** confirm which existing Auth account should receive Owner access. Current production has zero active role assignments. Do not assign privileged access based on an old audit event.
2. **Owner MFA:** after the correct Owner is confirmed, enroll and verify an authenticator (AAL2), then test Owner dashboard, role delegation, payment review and audit logging.
3. **CI account:** browser E2E needs valid GitHub Actions secrets `NEXTGEN_E2E_EMAIL` and `NEXTGEN_E2E_PASSWORD` for a dedicated Supabase test account. Last run reached sign-in but Supabase Auth rejected the configured credentials (HTTP 400). Never paste secrets into chat, screenshots or logs. The workflow now excludes Playwright error-context files from artifacts and clears the password field before failure snapshots.
4. **Auth security:** Supabase documents leaked-password protection as Pro plan and above. If this project is on Pro+, enable it at Authentication → Sign In / Providers → Email. If on Free, configure a strong minimum password length and character requirements; also review email confirmation, SMTP delivery, OTP expiry, CAPTCHA/bot protection and Auth rate limits.
5. **AI provider:** set and verify `OPENAI_API_KEY` and `GEMINI_API_KEY` in Supabase Edge Function secrets. Secret values are not readable through the connected tools; live provider/fallback behavior is not yet verified.
6. **Multi-account authorization:** test Owner, Super Admin, Admin, workspace-scoped Moderator and ordinary user accounts, including permission revocation and cross-workspace isolation. Only one Auth user currently exists, so this cannot be fully exercised yet.
7. **Hosting:** confirm the production Cloudflare Pages project/domain and verify its deployment. A Cloudflare Worker deployment is separate from Pages; a previous Worker deployment failed. Add and verify CSP, HSTS, frame protection, MIME sniffing protection, Referrer-Policy, Permissions-Policy and Auth redirect allow-list.
8. **Final quality:** complete live mobile/accessibility checks, dependency review, backup/restore rehearsal and post-deploy smoke tests.

## Features still incomplete or intentionally limited

- Payment is manual TrxID submission. There is no official bKash/Nagad/Rocket merchant API or automatic provider verification. Owner must verify the provider transaction before approval.
- AI currently supports text chat only. Real OpenAI/Gemini secrets and provider fallback have not been verified; file attachments and image analysis are not connected.
- Education currently includes sample course/quiz content; live classes, teacher uploads and certificates are not implemented.
- In-app notification producers cover payment and account-request status changes, and live inbox subscription code is in place. Email/push delivery and scheduled expiry notices are not complete; realtime browser verification remains pending.
- Help Centre FAQ articles and search are implemented; support ticket submission/tracking is not complete.
- Account deactivation/deletion requests can be submitted and reviewed, but automated deactivation/deletion processing is not implemented.
- Some advanced Tools and module features remain previews or planned work; do not advertise them as complete until each workflow has a backend and tests.

## Release rule

Do not publish or merge while required CI/security/authentication gates are failing. A green browser suite is not a penetration test. No team can honestly guarantee zero bugs; every discovered defect must be fixed and retested.
