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
