# NEXTGEN API Server Foundation

## Runtime
- PHP 8.2+ with PDO and pdo_mysql enabled.
- MySQL 8.0+ / InnoDB / utf8mb4.
- HTTPS is required in production.
- The web server document root must point to `server/public` only. Never expose repository root, SQL dumps, config or source files publicly.

## Local run
From the repository root, set database environment variables in your shell (do not create or commit a populated .env file), then run:

```sh
php -S 127.0.0.1:8080 -t server/public server/public/index.php
```

Check:
- `GET http://127.0.0.1:8080/api/v1`
- `GET http://127.0.0.1:8080/api/v1/health` — reports database connectivity without returning credentials or SQL errors.

## Database setup
1. Create a MySQL database and a restricted application user in the hosting control panel.
2. Import `database/mysql/001_identity_schema.sql`.
3. Import `database/mysql/002_platform_schema.sql`.
4. Set the DB environment variables on the server. Never put credentials in frontend JavaScript, GitHub, chat, or screenshots.
5. Run the health endpoint from the deployed server and confirm it returns HTTP 200.

The SQL files create tables only; they do not provision a hosted database, create hosting accounts, or seed a privileged Owner login.

## Current API scope
This is a safe server foundation: routing, JSON responses, security headers, PDO connection, and health checks. It is NOT the complete production API. Authentication, email, module CRUD, uploads, AI provider proxy, payments, authorization middleware, CSRF/session management, and automated integration tests must be implemented before public use. Unknown routes return 404 rather than fake success.

## Hosting gate
Hosting provider/control panel, PHP/MySQL versions, SSH/Composer availability, document-root control and email service are not yet known. Do not deploy until these are confirmed. For shared hosting, ensure the provider supports PHP 8.2+, PDO MySQL and a document root restricted to `server/public`.
