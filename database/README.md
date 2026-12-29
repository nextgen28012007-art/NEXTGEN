> **HISTORICAL MYSQL SCHEMA — DO NOT IMPORT FOR CURRENT NEXTGEN.** The active identity and data backend is Supabase Auth + PostgreSQL. This folder is retained as legacy reference only; importing this schema would create an unapproved parallel source of truth. For current backend instructions see [backend/README.md](../backend/README.md) and [backend/API_CONTRACT.md](../backend/API_CONTRACT.md).

# NEXTGEN Identity Database

This folder contains the initial MySQL schema for account identity and authentication.

## Requirements
- MySQL 8.0+ (InnoDB, utf8mb4)
- A database created from your hosting control panel / phpMyAdmin

## Import
1. Create a new MySQL database in your hosting panel.
2. Open phpMyAdmin and select that database.
3. Choose **Import** and upload `mysql/001_identity_schema.sql`.
4. Confirm that the tables were created.
5. Keep the database name, username and password private. They belong in the server-side environment configuration, never in this repository or browser JavaScript.

## Tables
- `users`: profile, password hash, verification status and account state.
- `roles`, `permissions`, `role_permissions`: least-privilege access model.
- `email_verification_tokens`: hashed, expiring, single-use verification tokens.
- `password_reset_tokens`: hashed, expiring, single-use reset tokens.
- `user_sessions`: hashed session tokens with expiry/revocation.
- `auth_audit_logs`: authentication/security event history.

## Important security rules
- Store only server-generated password hashes (Argon2id or bcrypt); never store plaintext passwords.
- Store only hashes of random verification, reset and session tokens; never store or log raw tokens.
- Registration must always assign the `member` role on the server. Ignore/reject any client-supplied role or permission field.
- A new account remains `pending_verification` until its email is verified; only then activate it.
- Rate-limit registration, login, verification resend and password-reset endpoints.
- Use HTTPS, CSRF protection, secure HttpOnly/SameSite cookies, prepared queries/ORM, and generic login/reset errors.
- Owner and administrator role assignment must be a protected server-side action with audit logging. Do not seed a public/default Owner account.
- Moderator access must later be restricted to its own Business Tools store/tenant on every server request.

## Current integration status
This is a database schema, not a live database connection. The current website pages are static HTML/CSS/JavaScript previews. A server-side backend/API and private hosting database credentials are still required before registration, login, email delivery or persistence can work. Do not enter real passwords on the preview page.
