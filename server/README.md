# NEXTGEN API Server Foundation

## Runtime
- PHP 8.2+ with PDO and pdo_mysql enabled.
- MySQL 8.0+ / InnoDB / utf8mb4.
- HTTPS is required in production.
- The web server document root must point to server/public only. Never expose repository root, SQL dumps, config or source files publicly.

## Local run
Set database environment variables in your shell (do not commit populated secrets), then run:
php -S 127.0.0.1:8080 -t server/public server/public/index.php

Check GET /api/v1 and GET /api/v1/health.

## Database setup
1. Create a MySQL database and restricted application user in hosting.
2. Import database/mysql/001_identity_schema.sql.
3. Import database/mysql/002_platform_schema.sql.
4. Import database/mysql/003_firebase_identity.sql.
5. Set DB and Firebase environment variables on the server.
6. Confirm the health endpoint returns HTTP 200.

## Firebase identity
Install dependencies with Composer from server/ using composer install --no-dev --classmap-authoritative. Set FIREBASE_CREDENTIALS to the absolute path of the Firebase service-account JSON stored outside the repository and public web root. See firebase/README.md.
The API verifies Firebase ID tokens with Kreait Firebase Admin SDK. A verified Firebase UID must have an explicit firebase_user_links row; accounts are never auto-linked merely because email addresses match. Secure account linking is not implemented yet, so unlinked identities receive ACCOUNT_NOT_LINKED.
GET /api/v1/auth/me requires Authorization: Bearer <Firebase ID token> and returns only an explicitly linked active NEXTGEN account.

## Current scope
This is an integration foundation, not a complete production backend. It includes routing, JSON responses, security headers, PDO connection, health checks and Firebase token verification for GET /api/v1/auth/me. Account linking, FCM delivery, upload metadata workflows, module CRUD, AI provider proxy, payments, complete authorization middleware and automated integration tests remain unimplemented.

## Hosting gate
Hosting provider/control panel, PHP/MySQL versions, SSH/Composer availability, document-root control and email service are not yet known. Do not deploy until confirmed. Shared hosting must support PHP 8.2+, PDO MySQL and a document root restricted to server/public.
