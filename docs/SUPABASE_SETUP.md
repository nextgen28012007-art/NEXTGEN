> **DATED SETUP NOTES — VERIFY BEFORE USE.** This document contains earlier setup guidance and may refer to Owner dashboards, role management or Admin Panel integration from a prior project phase. Admin/Owner/Super Admin/Admin/Moderator UI and architecture are deferred and must not be implemented in the User Panel. For current backend behavior follow [Backend README](../backend/README.md), [API Contract](../backend/API_CONTRACT.md), [Developer Start Here](00_DEVELOPER_START_HERE.md) and the current [Final Integration Matrix](FINAL_INTEGRATION_MATRIX.md). Any Auth/provider setting must be checked against the live project before action; this document is not proof of current configuration.

## Current project state override — 2026-12-20

This section supersedes earlier checklist statements below that said there was no Auth user or active Owner; those describe the pre-bootstrap state.

- Supabase project is Active. There is currently 1 Auth user and exactly 1 active Owner assignment.
- The Owner account currently has no verified TOTP factor. Enroll and verify an authenticator from NEXTGEN User Panel → Security before using Owner dashboard, role changes or other MFA-gated operations.
- There are no active Super Admin, Admin or platform Moderator assignments, no explicit permission grants and no business memberships at this audit.
- All 26 public tables have RLS and policies. Private tables intentionally have no direct client policies and are accessed through guarded functions.
- Edge Function `nextgen-ai-chat` is ACTIVE at version 4 with JWT verification enabled. The connected tools cannot inspect whether `OPENAI_API_KEY` or `GEMINI_API_KEY` are present; set them in Edge Function Secrets and test live AI responses.
- Auth leaked-password protection remains disabled and must be enabled in the Supabase Dashboard.
- No Storage buckets exist; no active file-upload feature currently requires one.
- The final hosting provider/domain is not configured, so production Auth redirect URLs, CSP/HSTS and other host-level security headers remain pending.

# Supabase setup checklist for NEXTGEN

Project: NEXTGEN  
Project ref: `pmxplsuezcyxcvypvkmt`  
Region: Singapore  
Project status last verified: Active / Healthy  
Project URL: `https://pmxplsuezcyxcvypvkmt.supabase.co`

## What is already configured

- PostgreSQL identity and role foundation.
- Roles: member, owner, super_admin, admin, moderator.
- Permission catalogue and business workspace/membership tables.
- RLS on all seven private tables and on `public.user_profiles`.
- No direct `anon` or `authenticated` access to the private schema.
- Signup trigger that creates a profile row.
- Guarded `public.assign_platform_role(uuid,text,text)` RPC.
- Active role/permission duplicate-prevention indexes.
- Public-schema default privileges hardened against broad automatic client grants.

## Required Auth dashboard setup

In Supabase Dashboard, open the NEXTGEN project and:

1. Open **Authentication → URL Configuration**.
2. Set the real website URL only after the final domain is known. Until then, use the exact local development origin when testing.
3. Add the exact redirect URL used by the app to the allowed redirect URLs. Do not use a broad wildcard for production.
4. Open **Authentication → Providers → Email** and confirm email/password sign-in is enabled.
5. Keep email confirmation enabled.
6. Configure a verified SMTP sender before relying on production verification or password-reset delivery. Do not put SMTP credentials in GitHub or chat.
7. Review the confirmation and password-reset email templates.
8. Test signup, confirmation, login, logout and password recovery with a test account.

## Owner bootstrap

There is currently no Auth user and no active Owner assignment.

1. Create the intended Owner account through the app after the frontend Auth integration is deployed, or add it through the Supabase Auth dashboard.
2. Verify the email address.
3. Use the Auth user's UUID for a one-time, trusted database-side Owner bootstrap.
4. Never allow public signup, browser metadata, or the role-assignment RPC to grant the Owner role.
5. Never send passwords, OTPs, access tokens or service-role keys in chat.

## Browser configuration

The browser may contain only:
- Project URL.
- Supabase publishable key (or legacy anon key if the project still uses that key format).

Never expose:
- service-role key or secret API key.
- Database password.
- SMTP password.
- Supabase personal access token.

## Role assignment RPC

The RPC `public.assign_platform_role(target_user_id, target_role_code, operation)` accepts:
- `operation`: `grant` or `revoke`.
- assignable roles: `super_admin`, `admin`, `moderator`, `member`.
- Owner can manage these roles.
- Super Admin can manage only Moderator/Member and only when explicitly granted `roles.assign`.
- The RPC cannot create or revoke an Owner.
- Calls require an authenticated JWT; anonymous execution is revoked.

The RPC `public.assign_user_permission(target_user_id, target_permission_code, operation)` allows only an active Owner to grant/revoke explicit permission codes. It writes an audit record and cannot be used to grant permissions to the caller themselves. Anonymous execution is revoked.

## Security Advisor notes

The seven `rls_enabled_no_policy` notices on private tables are expected because those tables are intentionally not exposed to browser roles. Do not add permissive client policies just to silence the notices.

The Advisor also flags the SECURITY DEFINER role RPC because authenticated users can execute it. This is intentional for the controlled API boundary; its body checks `auth.uid()`, active role assignments and explicit permissions, and its execute grant is restricted to `authenticated`. Conduct an independent security review before production.

## Still pending

- No Auth users or Owner account.
- SMTP configuration and delivery test.
- Frontend Auth forms connected to Supabase.
- Separate User Panel/Admin Panel backend integration and route guards.
- Business tenant isolation tests.
- Storage buckets and object policies.
- Module APIs, AI provider integrations and usage controls.
- Payment gateway verification.
- Hosting and production deployment.


## User Panel Auth and profile integration update
- User Panel now uses Supabase Auth directly from the browser with the publishable key only.
- Auth page: `/account/auth.html`; the app sends confirmation and recovery links back to this page.
- Add the final site origin plus `/account/auth.html` to Supabase Authentication URL Configuration → Redirect URLs. Set the Site URL to the final production origin only after the hosting domain is known.
- Test signup with a separate test email, open the confirmation link, sign in, request password recovery, and set a new password. Do not use the Owner account for destructive testing.
- New table `public.account_activity` stores a limited set of per-user account events. RLS restricts reads and inserts to the matching `auth.uid()`.
- `public.user_profiles` now includes optional `phone_number` and `bio`; users may update only their own profile. Email remains managed by Supabase Auth.
- No service-role key is used in browser code. The public publishable key is safe to include in frontend configuration when RLS and policies are correctly enforced.


## User Panel security/privacy/notification/workspace schema
- Four new tables: `user_notification_preferences`, `user_notifications`, `user_privacy_preferences`, `user_workspace_items`.
- RLS is enabled on all four. Each row policy requires the signed-in user's `auth.uid()` to match `user_id`.
- Anonymous access is revoked. Notification inbox content is read-only for users; only `read_at` is updateable by authenticated users.
- `user_workspace_items` supports project, note and saved-link metadata. It is not a file-storage bucket.
- Optional TOTP MFA is implemented using Supabase Auth MFA. Users can enroll and verify from `/account/security.html`; no account is forced to enroll by default.
- The Security page supports password update and global sign-out. Global sign-out invalidates the account's sessions through Supabase Auth.
- Privacy preferences default to opt-out. Do not use profile discoverability or personalization until product features explicitly enforce these flags.
- Notification preferences are saved, but actual email delivery and event producers are not yet connected. Set up and test Auth email redirects/SMTP separately.
