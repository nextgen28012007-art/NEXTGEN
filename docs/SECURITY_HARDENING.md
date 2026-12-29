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

## Current live audit addendum — 2026-12-29

This addendum supersedes earlier table counts and Advisor snapshots above.

- Live schema inventory: 39/39 public tables and 8/8 private tables have RLS enabled.
- 94 public RLS policies exist. Private tables have no policies and no direct anon/authenticated table grants; this is intentional while private access remains behind narrowly scoped functions.
- public.user_block_cooldowns has RLS enabled but no policy and no anon/authenticated table grants; keep it internal-only.
- Security Advisor: leaked-password protection remains disabled (warning) and 9 informational RLS-enabled/no-policy findings (eight private tables plus public.user_block_cooldowns).
- Performance Advisor: 3 unindexed foreign keys (education_classes.created_by, home_feed_comments.user_id, user_block_cooldowns.blocked_id) and 33 unused-index informational findings. Do not change indexes without workload/query-plan review.
- Storage inventory: one private home-feed bucket, 1 MiB limit, JPEG/PNG/WebP only. The current Friends UI references profile-media, which is absent from the bucket inventory; resolve this mismatch before release.
- nextgen-ai-chat is ACTIVE at version 11 with JWT verification. The deployed code uses OpenAI primary and automatic Gemini fallback; confirm this matches the approved provider-switching policy.
- Five public SECURITY DEFINER functions inspected are trigger-oriented, have an empty search_path and postgres-only ACL. Private SECURITY DEFINER functions remain internal and require continued source/grant review.
- Production Cloudflare headers/WAF, Auth URL/SMTP settings, provider secret availability, GitHub branch protection, backup/restore and independent penetration testing remain unverified.

This is a read-only database/configuration snapshot. It is not a penetration test or production-readiness certificate.
