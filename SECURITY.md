# NEXTGEN layered security notes

This repository is a static Cloudflare Pages application that calls Supabase directly from the browser. A browser-only script cannot protect Supabase APIs, and an in-memory rate limiter in a Pages isolate would not provide reliable global enforcement.

## Included in this change
- Stronger response security headers for static assets.
- A report-only Content Security Policy to observe compatibility before enforcing it.
- No Supabase schema, RLS, authentication, payment, or user data changes.

## Required server-side controls before claiming full protection
1. Enable Cloudflare managed WAF rules and DDoS protections for the Pages custom domain.
2. Add rate limits at Cloudflare for authentication, payment submission, and other sensitive routes where the traffic actually passes through Cloudflare.
3. Enforce authorization and validation in Supabase Edge Functions / database policies. Never trust role or permission checks performed only in browser JavaScript.
4. Review CSP reports and all third-party dependencies; only then convert the policy from Report-Only to enforced CSP.
5. Test with the existing Playwright suite and verify the deployed production domain.

## Important limitation
The Cloudflare dashboard WAF and rate-limit controls cannot be activated by repository code alone. Do not represent these controls as enabled until the Cloudflare zone configuration has been verified.
