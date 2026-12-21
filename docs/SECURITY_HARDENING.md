# NEXTGEN Security Hardening

Updated: 2026-12-20  
Project: NEXTGEN Supabase + Cloudflare Pages

## Verified production state

- Supabase inventory: 27 public tables and 8 private tables. RLS is enabled on all 35 tables.
- Supabase Advisor no longer reports unindexed foreign keys after migration `20261220141010_add_payment_review_foreign_key_indexes`.
- Supabase Advisor still reports one security warning: leaked-password protection is disabled.
- Eight private-schema RLS-enabled/no-policy notices are informational and intentional. The private schema is not exposed for direct browser table access; privileged operations use narrowly scoped server-side functions.
- Current Auth inventory: one Auth user and zero active platform role assignments. Do not infer the intended Owner from historical audit events. The Owner account must be explicitly confirmed and enroll TOTP before privileged controls can be used.
- The live `nextgen-ai-chat` Edge Function is version 7. Its deployed source has not been verified as matching the current GitHub branch. Provider secrets and live OpenAI/Gemini fallback behavior remain unverified.
- Cloudflare Pages preview deployments have succeeded. A separate Cloudflare Workers service is configured with `npx wrangler preview`, but this repository contains no Worker entry point or Wrangler configuration. That Worker build fails independently of Pages.
- Latest browser E2E run must complete successfully before the branch can be considered validated. Earlier runs on superseded commits were cancelled.
- Current production custom-domain response headers and Supabase Auth redirect allowlist have not been independently verified.

## Database controls

- Keep RLS enabled on all exposed tables.
- Keep private role, permission, membership and audit tables inaccessible to direct browser table access.
- Keep privileged actions behind reviewed server-side functions with identity, MFA and role/workspace checks.
- Do not grant Owner, Super Admin, Admin or Moderator roles based on an old audit record or an assumed account.
- Manual TrxID review must remain manual: only activate a subscription after checking the payment against the provider's official record.

## Hosting response headers

Cloudflare Pages serves the static User Panel. The repository `_headers` file adds:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Strict-Transport-Security: max-age=31536000`

A strict Content Security Policy and Permissions Policy are not added blindly because the current application integrations and required browser capabilities must be inventoried first. Verify actual deployed response headers on both the Pages domain and any custom production domain.

## Required dashboard actions

1. Enable Supabase Auth leaked-password protection.
2. Confirm the intended Owner account explicitly, then enroll TOTP for that account.
3. Review Auth email confirmation, OTP expiry, bot/CAPTCHA protection, rate limits and redirect allowlist.
4. Resolve or disable the separate orphaned Cloudflare Workers service. Keep Cloudflare Pages as the static web deployment unless a real Worker entry point is intentionally introduced.
5. Configure provider keys as private Edge Function secrets; never expose them in browser code or repository files.
6. Verify production headers, HTTPS enforcement, domain configuration and role isolation with separate test accounts.

## Test scope and limitations

- Rollback-only database tests previously covered payment submission/cancellation, MFA-gated Owner review, subscription activation and renewal without retaining test data.
- Those tests do not replace successful current browser E2E or live tests with separate Owner, Super Admin, Admin, Moderator and regular-user accounts.
- A successful type check or Pages preview is not a penetration test.
- Do not merge or declare production readiness until the current CI checks and dashboard actions are complete.
