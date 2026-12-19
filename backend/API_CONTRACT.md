# NEXTGEN API Contract — v1 Identity

This document defines the intended API behavior before backend framework selection. It is a specification, not a running API.

Base path: `/api/v1`

## Public endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/register` | Create a pending member account |
| POST | `/auth/login` | Authenticate a verified account |
| POST | `/auth/logout` | Revoke current session |
| POST | `/auth/email/verify` | Consume a valid single-use email token |
| POST | `/auth/email/resend` | Resend verification with rate limits |
| POST | `/auth/password/forgot` | Request a password reset without account enumeration |
| POST | `/auth/password/reset` | Consume valid reset token and update password |
| GET | `/health` | Return minimal service health, without secrets |

## Authenticated endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/me` | Return current user's safe profile and role |
| PATCH | `/me` | Update allowed profile fields only |
| GET | `/me/sessions` | List the user's active sessions |
| DELETE | `/me/sessions/{id}` | Revoke an owned session |

## Registration contract
- Accept full name, email, optional phone, password and explicit terms acceptance.
- Validate and normalize input server-side.
- Hash password with the framework's secure password hasher.
- Assign the `member` role on the server. Ignore/reject browser-supplied role, role_id, permission or status fields.
- Create account in `pending_verification` state.
- Generate a cryptographically random, expiring, single-use verification token; store only its hash.
- Send verification through configured server-side mail transport. If mail is unavailable, return a safe setup error; never pretend the email was sent.
- Do not issue a fully authenticated session until email verification succeeds.

## Login contract
- Use generic errors that do not disclose whether an email exists.
- Reject pending, suspended or deleted accounts.
- Rate-limit by account identifier and source.
- Use secure, HttpOnly, SameSite cookies over HTTPS; protect state-changing requests with CSRF defenses.
- Rotate session identifiers after authentication and revoke sessions on logout/password reset as appropriate.

## Error format
Return a consistent JSON envelope with a stable machine-readable `error.code` and safe human-readable `error.message`. Never include stack traces, SQL errors, secrets or raw tokens.

## Authorization rules
- Deny by default and check permission server-side on every protected request.
- User Panel and Admin Panel remain separate.
- Owner has full platform authority.
- Super Admin and Admin receive only explicitly granted permissions.
- Moderator access is restricted to its own Business/Store tenant; tenant scoping must be checked for every record operation.
- A user cannot alter their own role or permissions.

## Required tests before release
- Valid/invalid registration and duplicate email/phone.
- Password never stored in plaintext.
- Client-supplied elevated role is ignored/rejected.
- Expired, reused and malformed verification/reset tokens fail.
- Pending/suspended/deleted accounts cannot authenticate.
- Login rate limiting and generic error behavior.
- Session rotation, logout revocation and CSRF behavior.
- User cannot access another user's profile/session.
- Moderator cannot access another store or global administration.
- Email delivery failure is handled honestly and safely.

## Status
Specification only. No API server, route handlers, mail provider or live database connection exists yet.
