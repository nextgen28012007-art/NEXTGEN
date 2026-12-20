## Latest verification addendum — 2026-12-20

- Public schema: **26/26** tables have RLS enabled; no public table was found without a policy.
- Function boundary: **0** SECURITY DEFINER functions remain in `public`; the current catalog contains **16** private SECURITY DEFINER implementations, and **0** are executable by `anon`. Their definitions use an empty search path and apply identity/role/workspace checks appropriate to each operation.
- Auth/roles: one Auth user and one active Owner assignment exist. No active Super Admin, Admin or platform Moderator assignment, explicit permission grant or business membership was present at audit time. There are currently **0 verified TOTP factors**, so the Owner must enroll an authenticator before privileged controls can be used.
- Security Advisor: leaked-password protection remains disabled (WARN); seven private-schema RLS-enabled/no-policy notices remain informational and intentional because direct browser table access is not granted.
- Performance Advisor: nine multiple-permissive-policy findings and 30 unused-index INFO findings remain. The policies were not collapsed without reviewing their distinct read/write predicates; unused indexes were not dropped because several support foreign-key maintenance and future workload.
- Storage: no Storage buckets exist and no active frontend Storage upload flow was found. No empty bucket was created.
- Community moderation: the authorization function requires verified MFA and either Owner or Admin/Super Admin plus explicit `community.moderate`; a business Moderator does not gain platform-wide moderation.
- Business isolation: workspace reads are constrained to the caller's own active membership; writes require verified MFA and membership in that exact workspace. Team membership grant/revoke is restricted to the workspace owner.
- Browser validation: GitHub Actions Run #77 on the merged main commit passed **16/16** E2E tests, including the server-side Community Moderation denial path. This is not a full penetration test or a live multi-role adversarial test.
- Unresolved account/hosting controls: the connected tools cannot toggle leaked-password protection, inspect Edge Function secret values, or read GitHub branch protection (403 permission denial). The repository rulesets endpoint returned no rulesets. Hosting is not configured, so response headers and production Auth redirects remain unverified.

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
