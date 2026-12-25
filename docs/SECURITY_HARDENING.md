## Latest verification addendum — 2026-12-25

- Current Supabase audit: **28/28** exposed public tables have RLS enabled; no public table without a policy was found.
- No SECURITY DEFINER functions remain in public; no private SECURITY DEFINER function is executable by anon; no direct anon/authenticated table grants exist on the private schema.
- One anon privilege remains in the exposed schema: SELECT on public.education_classes. This is an intentional public-read surface only if the class catalog is meant to be public; verify that its rows contain no private/student data and that its SELECT policy exposes only published class metadata.
- The active nextgen-ai-chat Edge Function has JWT verification enabled.
- One verified TOTP factor exists in Auth. This confirms an enrolled factor exists, but does not prove every privileged account has MFA; perform role-by-role checks with separate accounts.
- Supabase Security Advisor reports one warning: leaked-password protection is disabled. The connected Supabase tools do not expose a control to toggle this Auth setting, so it remains a required Dashboard action.
- Eight private tables have RLS enabled without policies by design; direct browser table grants are absent. Access should remain through narrowly scoped, authenticated functions.
- This audit is database/configuration inspection, not a full penetration test. Production response headers and real multi-account authorization tests must still be verified after deployment.

## Hosting response headers added for Cloudflare Pages

The root _headers file adds:
- X-Content-Type-Options: nosniff
- X-Frame-Options: SAMEORIGIN
- Referrer-Policy: strict-origin-when-cross-origin
- HSTS with a six-month max-age (without includeSubDomains, to avoid imposing policy on unrelated shared subdomains).
- A Permissions Policy that allows same-origin camera/microphone features and disables geolocation.

A strict Content-Security-Policy is intentionally not enabled in this change: the current site uses inline scripts and external SDK/CDN resources, and a restrictive policy could break authentication, AI, voice, or other existing modules. Build a CSP only after a complete script/style/connect/image/font origin inventory and report-only validation.

## Remaining owner actions

- Enable leaked-password protection in Supabase Dashboard → Authentication → Settings / Password Security.
- Confirm the public education_classes SELECT policy only exposes intended published class information.
- Test access using separate Owner, Super Admin, Admin, Moderator, and ordinary-user accounts; include cross-user payment/profile reads and direct /admin/ requests.
- Verify the deployed response headers on the actual Production hostname. A committed _headers file does not prove the Pages deployment has picked it up.
- Review branch protection/rulesets and dependency alerts; the connected GitHub permissions may not expose all repository security settings.

## Previous audit history

Earlier sections contain historical findings; their dates and counts describe prior audits, not the current state.