# NEXTGEN layered security notes

NEXTGEN is a static Cloudflare Pages application backed by Supabase. Browser-side controls alone cannot secure Supabase APIs; authorization and abuse controls must be enforced server-side.

## Controls verified in the current Supabase project

- The `nextgen-ai-chat` Edge Function is active and requires a valid JWT.
- The function restricts browser CORS origins to `https://nextgen-9b6.pages.dev`.
- AI requests are checked against the caller's own conversation and message rows.
- A database-backed per-user AI limit allows at most 10 requests per minute. The limit is enforced through a private `SECURITY DEFINER` function with an empty search path and a non-public rate-limit table.
- Owner role and sensitive role/permission changes require verified MFA.
- Payment approval/rejection is performed by a private database function that checks MFA-verified Owner access and validates the selected plan amount/currency before granting a subscription.
- Payment-request creation is now rate-limited in a database trigger to 3 requests per authenticated account per 10 minutes. A transaction-scoped advisory lock serializes concurrent inserts; the database assigns the creation timestamp and rejects attempts to backdate it.
- Public-schema application tables reviewed in this audit have RLS enabled. Private role/permission tables have no client-facing policies, which preserves default-deny access.

## Second firewall: application and backend enforcement

The application/backend layer has the following server-side controls in place:

- Supabase Auth applies native IP-based rate limits to sign-in, sign-up, OTP, token, verification, and MFA endpoints. These limits protect the direct Supabase Auth API even though browser clients call Supabase directly; project-specific overrides must be reviewed in Authentication > Rate Limits.
- AI generation is limited in the database to 10 requests per authenticated user per minute. The Edge Function fails closed if the limit cannot be checked.
- Payment-request creation is limited in the database to 3 submissions per authenticated account per rolling 10 minutes. A transaction advisory lock serializes concurrent attempts.
- Sensitive Owner, role, permission, payment-review, and business-team administration paths require the existing verified-MFA and role/permission checks.
- Database functions in the private schema use an empty search_path. The audit found no private SECURITY DEFINER function executable by anon. The private schema is not granted to anon; authenticated has schema USAGE for the existing wrapper/function design. Confirm in Supabase Dashboard > API that `private` is not included in Exposed schemas.
- RLS remains enabled on the reviewed public application tables. Private tables with RLS but no policies are intentionally default-deny.

### Remaining dashboard verification for this layer

- The current project setting for Auth rate limits could not be read through the available database connection; verify the effective values in [Authentication > Rate Limits](https://supabase.com/dashboard/project/pmxplsuezcyxcvypvkmt/auth/rate-limits).
- Enable Leaked Password Protection in Supabase Auth password security settings. The current Security Advisor reports it disabled.
- Review whether CAPTCHA/Turnstile is needed for signup and password-reset abuse. Do not enable it until the site key, secret, and frontend flow are configured and tested.
- Confirm `private` is absent from the Data API exposed-schema list. Do not add `private` to exposed schemas.

## Included in this change

- Stronger static response security headers and a report-only CSP.
- AI Edge Function responses add no-store and defensive response headers.
- AI Edge Function now requires JSON and rejects request bodies larger than 1 KiB, including streamed bodies.
- A database migration adds the payment-request rate guard. Email OTP length, MFA enrollment, payment receiver details, payment approval workflow, and existing user data are unchanged.

## Outstanding work before claiming full protection

1. Verify Cloudflare managed WAF and DDoS settings for the production zone.
2. Verify Supabase Auth's configured sign-in rate limits and add edge-level IP-based protection where supported. Payment submissions now have a per-account database limit, but this is not a global IP-based firewall.
3. Diagnose the separate `nextgen` Worker build failure from Cloudflare build logs. The Pages Preview build succeeded, but the Worker was not deployed. The dashboard build log was not accessible to this repository audit, so the precise failure reason is not yet confirmed.
4. Review CSP reports and all third-party dependencies before converting Report-Only CSP to enforcement.
5. Run automated tests and verify the production domain after changes are reviewed and deployed.

## Important limitations

Cloudflare dashboard WAF and rate-limit controls cannot be activated by repository code alone. A successful Pages Preview does not prove the separate Worker is deployed or that Supabase API traffic passes through that Worker. Do not claim these controls are enabled until their configuration and live behavior are verified.
