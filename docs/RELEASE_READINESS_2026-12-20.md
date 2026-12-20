# NEXTGEN release readiness — 2026-12-20

This document records the latest live checks and supersedes older contradictory status statements in earlier audit notes.

## Confirmed live checks

- Supabase project is active on PostgreSQL 17.
- 26 public tables were returned by the current schema inventory; every listed public table has RLS enabled and at least one policy.
- The current function inventory contains 16 private SECURITY DEFINER implementations, all with an empty search_path; none is executable by `anon`. Public browser-facing RPCs use SECURITY INVOKER wrappers.
- Current Supabase Auth inventory: one Auth user and one profile, but **zero role-assignment rows**. The audit log contains an earlier `platform.owner_bootstrapped` event, but no Owner assignment currently exists. Therefore Owner-only operations are blocked until the intended Owner account is confirmed and safely bootstrapped.
- Current Security Advisor warning: leaked-password protection is disabled. Performance findings include nine overlapping permissive-policy warnings; these need predicate-by-predicate review before consolidation.
- The `nextgen-ai-chat` Edge Function is ACTIVE at version 7 with JWT verification enabled. The connected tools cannot inspect provider secret values, so real OpenAI primary/Gemini fallback operation remains unverified.
- No Supabase Storage buckets exist.
- Hosting/domain details and production security headers remain unverified.

## Payment lifecycle work in PR #5

PR: https://github.com/nextgen28012007-art/NEXTGEN/pull/5

- Adds a private-by-default `user_subscriptions` table with user-scoped read access.
- Adds Owner + verified MFA RPCs to list payment requests and approve/reject them.
- A TrxID is never treated as automatic proof of payment. The Owner must verify the transaction in the official provider record before approval.
- Approval marks the payment paid and activates a subscription. Same-plan renewal preserves remaining paid time; a plan change replaces the current active subscription.
- Fixes the current payment form/schema mismatch: the browser inserts only permitted fields and relies on the database default `created` status.
- Connects User Panel subscription display and payment history to Supabase.
- The migration was run in rollback-only transactions. Tests verified user payment insertion under RLS, Owner review, activation, future expiry and same-plan renewal. Temporary role assignments and test payments were rolled back; no schema or test data was retained in production.
- This PR is still draft and its browser E2E run is pending/failing until the configured CI test account can authenticate.

## Current browser test blocker

Run #206: https://github.com/nextgen28012007-art/NEXTGEN/actions/runs/50629370949

- 5 tests passed and 12 authenticated tests failed at Supabase sign-in.
- Supabase returned HTTP 400 `Invalid login credentials` for the configured GitHub Actions test account.
- This is a CI test-account credential/configuration problem, not evidence that all those app routes are broken.
- Update GitHub Actions secrets `NEXTGEN_E2E_EMAIL` and `NEXTGEN_E2E_PASSWORD` to match a valid dedicated Supabase test account. Never share the values in chat or screenshots.

## Release blockers requiring owner action

1. Confirm which existing Auth account is the intended Owner account before assigning privileged Owner access. Do not share the password or OTP.
2. Complete TOTP enrollment on that account so privileged Owner RPCs can pass the AAL2 check.
3. Enable Supabase Auth leaked-password protection and review email confirmation, SMTP, OTP expiry, CAPTCHA/bot protection and rate limits.
4. Configure valid GitHub Actions E2E test-account secrets without sharing them.
5. Add and verify the OpenAI and Gemini Edge Function secrets in Supabase Dashboard, then test a real authenticated AI request and fallback.
6. Confirm hosting provider/domain and configure CSP, HSTS, frame protections, MIME sniffing protection, Referrer-Policy, Permissions-Policy and Supabase Auth redirect allow-list.
7. Complete live multi-account tests for Owner, Super Admin, Admin, business-scoped Moderator and ordinary users.
8. Complete independent security review, accessibility/mobile tests, backup/restore rehearsal and final release regression.

## Launch rule

Do not merge unfinished draft PRs or publish to production while a required security, authentication, payment, or deployment gate remains unresolved. A passing browser suite is not a penetration test or production certification.
