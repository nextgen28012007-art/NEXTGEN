# NEXTGEN Backend Readiness

This folder documents the backend setup gate. It intentionally does not contain credentials or a pretend API implementation.

## Planned backend
Laravel (PHP) with MySQL and versioned REST endpoints, subject to confirmation that the existing hosting plan supports the required PHP version, Composer dependencies, public document root and deployment workflow.

## Before creating the application
Confirm the following in the hosting control panel:
- Hosting provider and control panel.
- Supported PHP version and required PHP extensions.
- MySQL/MariaDB version.
- SSH access and Composer availability (or the provider's supported deployment method).
- Ability to point the domain document root to Laravel's `public/` directory.
- HTTPS certificate and outbound SMTP/email capability.
- Scheduled tasks/cron support if later required.

Do not upload a Laravel project or expose its `.env`, source files, storage, or database configuration through the public web root.

## Environment variables (names only)
The production environment will need values supplied privately in the hosting environment:
- `APP_ENV`
- `APP_KEY`
- `APP_DEBUG`
- `APP_URL`
- `DB_CONNECTION`
- `DB_HOST`
- `DB_PORT`
- `DB_DATABASE`
- `DB_USERNAME`
- `DB_PASSWORD`
- Mail transport settings for verification and password-reset messages.

Never commit actual values, screenshots containing secrets, or a populated `.env` file.

## Identity schema
The initial MySQL schema is at `database/mysql/001_identity_schema.sql`. Import it only after creating a database and a database user with the minimum required privileges. Follow `database/README.md`.

## Authentication requirements
- Validate all input on the server.
- Hash passwords with a supported password-hashing algorithm.
- Store only hashes of random, expiring, single-use verification/reset/session tokens.
- Assign the `member` role on the server; never trust a role supplied by the browser.
- Keep unverified accounts pending until successful email verification.
- Use HTTPS, CSRF protection, secure HttpOnly/SameSite cookies, rate limits and generic auth errors.
- Enforce authorization on every protected route and record operation.
- Log sensitive security events without recording passwords or raw tokens.

## Current state
No Laravel application, live database connection, API routes, mail delivery or production authentication has been deployed yet. The next step is hosting compatibility confirmation, not entering secrets into GitHub or this chat.
