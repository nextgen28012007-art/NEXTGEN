## Latest verification addendum — 2026-12-20

- Production database inventory: **27 public tables and 8 private tables**; RLS is enabled on all 35.
- Supabase Advisor no longer reports unindexed foreign keys after migration `20261220141010_add_payment_review_foreign_key_indexes`. It still reports leaked-password protection disabled.
- Eight private-schema RLS-enabled/no-policy notices are informational and intentional: the private schema is not exposed for direct browser table access; privileged operations use reviewed server-side functions.
- Production Auth inventory currently contains **one Auth user and zero active platform role assignments**. A historical bootstrap audit event is not sufficient evidence to grant Owner. The intended Owner account must be explicitly confirmed, then enroll TOTP before using privileged controls.
- The deployed `nextgen-ai-chat` Edge Function is version 7. Its live source/configuration has not been verified as matching the current GitHub branch. Provider secrets and live OpenAI/Gemini fallback behavior remain unverified.
- Cloudflare Pages preview deployments have succeeded. A separate Cloudflare Workers service is configured with `npx wrangler preview` but this repository has no Worker entry point or Wrangler configuration; that Worker build fails independently of Pages.
- Current browser E2E run is pending. Earlier E2E attempts on superseded commits were cancelled; do not report the latest suite as passed until the current run completes.
- Hosting response headers and production Auth redirect allowlist have not yet been verified. The repository is adding a conservative Cloudflare Pages `_headers` file; final deployed response headers still require a live check.
- These checks are not a full penetration test or a live multi-role adversarial test.

# NEXTGEN Security Hardening

Updated: 2026-12-20  
Project: NEXTGEN Supabase (Singapore)

## Enforced in the database

- All 26 tables in the exposed `public` schema have Row Level Security enabled.
- Private role, permission, business-membership and audit tables have RLS enabled and no direct client table policies. Authenticated users have no direct SELECT/INSERT rights on those private tables.
- Duplicate `user_profiles` UPDATE policy removed; one owner-bound policy remains.
- All 11 privileged SECURITY DEFINER implementations were moved from the exposed `public` schema into `private`. The browser-facing public RPCs are SECURITY INVOKER wrappers. At audit time, there were zero SECURITY DEFINER functions left in `public`, and zero private SECURITY DEFINER functions executable by `anon`.
- Private privileged functions use an empty search_path and check the authenticated identity and relevant role/permission/workspace scope.
- MFA (AAL2) is now required for Owner console access, platform role changes, permission delegation, community moderation, business team administration, and business write operations.
- Moderator accounts cannot receive platform-wide explicit permission grants. Community moderation requires Owner, or Admin/Super Admin plus the explicit `community.moderate` permission and verified MFA.
- Super Admin role assignment remains limited to Moderator/Member and requires the explicit `roles.assign` permission. Admin cannot self-elevate or assign roles through that RPC.
- Business writes require active membership in that specific workspace and verified MFA; workspace reads remain scoped to the caller's own workspace memberships.
- Public and anon execution was revoked from the privileged RPC wrappers and private implementation functions; authenticated access is explicitly granted where the frontend needs it.
- No Storage buckets currently exist, so there are no public file buckets or storage object policies to expose.

## Verification performed

- Confirmed 26/26 public tables have RLS enabled.
- Confirmed one UPDATE policy remains on `public.user_profiles`.
- Confirmed zero public SECURITY DEFINER functions.
- Confirmed zero private SECURITY DEFINER functions executable by anon.
- Confirmed the private community moderation policy now calls `private.can_moderate_community()`.
- Simulated JWT claims in a rolled-back SQL transaction: AAL1 does not pass the MFA helper; a non-Owner with AAL2 still does not become Owner or community moderator; an Owner with simulated AAL2 can pass the Owner/MFA checks and the Owner snapshot wrapper returns JSON.
- Earlier cross-user RLS check returned zero rows for another user's profile, activity and AI conversations.
- These are database-level checks and simulated claims, not a full independent penetration test or a live authenticator enrollment test.

## Required Owner setup

The Owner account had no verified TOTP factor at the time of this audit. Because privileged operations now require AAL2, the Owner console and privileged controls will remain blocked until the Owner enables an authenticator:

1. Sign in to NEXTGEN.
2. Open User Panel → Security.
3. Set up an authenticator app and complete the 6-digit verification.
4. Open Owner Dashboard again. Future sign-ins will request the authenticator code before continuing.

The shared sign-in page now contains a TOTP challenge step for accounts that have MFA enrolled.

## Dashboard actions still required

- Supabase Auth leaked-password protection is still disabled. Enable it in Authentication / Auth Providers settings; it cannot be changed through the connected Supabase tools used in this session.
- Review Auth email confirmation, OTP expiry (one hour or less), bot/CAPTCHA protection, and Auth rate limits in the Supabase Dashboard.
- Confirm SSL enforcement and database network restrictions in project settings.
- Configure security response headers (CSP, HSTS, frame protections, MIME sniffing protection, Referrer-Policy and Permissions-Policy) on the final hosting provider. Hosting is intentionally not configured yet, so provider-specific headers have not been deployed.
- No SMTP provider, custom domain, or hosting details were supplied, so email delivery and host-level protections remain unverified.

## Remaining limitations

- Supabase Security Advisor still reports leaked-password protection disabled.
- Seven private tables show the informational RLS-enabled/no-policy notice by design: the private schema is not the browser API, direct table grants are absent, and access is through narrowly scoped functions.
- Performance Advisor still reports overlapping permissive policies on workspace/community/account-request tables. These are separate performance findings; they were not changed blindly because the policies implement different read/write authorization paths.
- MFA enforcement has been deployed, but the Owner must complete the TOTP enrollment before privileged controls can be used.
- A successful CI run after the latest code changes is still required. A passing browser test suite does not replace live role testing with separate Owner, Super Admin, Admin, Moderator and ordinary-user accounts.
- Do not treat the site as production-ready until the Dashboard actions, real multi-account role tests, host headers, dependency review and independent security review are complete.
