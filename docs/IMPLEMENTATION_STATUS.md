# NEXTGEN Implementation Status

Last reviewed: 2026-12-19

## Agreed product decisions
- Brand: NEXTGEN; theme: Modern Teal; languages: Bengali and English.
- Ten modules are in scope: AI, Tools, Business, Education, Design, Developer, Community, Account & Dashboard, Admin Panel and Payment System.
- User Panel and Admin Panel must remain separate.
- Hosting has already been purchased; provider, plan and runtime compatibility have not yet been verified.
- The real backend and live database connection are the next major implementation milestone. The initial database schema has now been committed.

## Repository frontend
- Main platform dashboard and shared CSS/JS.
- AI chat workspace preview (no real AI response/provider connection).
- Module catalog pages for Tools, Business, Education, Design, Developer and Community.
- Dedicated User Panel pages: Dashboard, Profile, Workspace, Activity, Subscription, Settings, Help Center and Auth preview.
- Separate Admin Panel feature catalog and role-policy preview.
- Payment and plan feature catalog (no payment processing).
- The pages are frontend foundations/previews, not a completed production platform.

## Database foundation committed
- `database/mysql/001_identity_schema.sql`: MySQL identity schema for users, roles, permissions, email verification tokens, password reset tokens, sessions and authentication audit logs.
- `database/README.md`: import instructions and security requirements.
- The schema is in GitHub only. It has not been imported into hosting MySQL and no live connection has been tested.
- No Owner account is seeded. Public registration must always assign the standard `member` role on the server.
- No real password, token, database credential or API key belongs in GitHub.

## Important frontend behavior
- `account/auth.html` and `account/auth.js` are preview-only. Registration, login, verification and password reset do not call an API, save records or send email.
- The auth page warns visitors not to enter real passwords or verification codes.
- The Help Center displays the WhatsApp contact number supplied by the project owner; it is not independently verified as a WhatsApp Business account.
- User Panel navigation remains separate from the Admin Panel.
- AI chat and module cards are not production-connected workflows.

## Remaining work — ordered
1. Confirm hosting provider/control panel and PHP/MySQL versions, SSH/Composer availability, document-root configuration and outbound email support.
2. Create a live MySQL database and restricted database user in the hosting panel; import the committed schema and verify table creation.
3. Select the compatible backend deployment approach (Laravel if hosting supports it; otherwise agree on a secure compatible alternative before implementation).
4. Implement server-side registration, login, email verification, password reset, secure sessions, role/permission checks, CSRF protection, rate limits and audit logging.
5. Connect the User Panel auth forms to the API and test the complete flows without exposing secrets.
6. Build and test module workflows, beginning with the agreed delivery sequence in the architecture document.
7. Add admin operations with server-enforced least privilege; keep User Panel and Admin Panel separate.
8. Integrate payment gateway only after server-side callback/signature verification is designed and tested.
9. Perform mobile/desktop, accessibility, security, backup and deployment checks.

## New preparation documents
- `docs/HOSTING_DISCOVERY_GUIDE.md`: safe steps to identify the hosting panel and share only non-secret technical details.
- `backend/API_CONTRACT.md`: version-one identity API endpoints, behavior, authorization rules and required tests. This is a specification, not a running API.

## Hosting information needed before backend setup
Please provide only non-secret information:
- Hosting provider and control panel name (for example cPanel, hPanel or DirectAdmin).
- Available PHP and MySQL versions.
- Whether SSH and Composer are available.
- Whether the hosting panel provides a document-root setting and email/SMTP service.

Never send hosting passwords, database passwords, API keys, verification codes or private tokens in chat.

## Completion standard
A feature is complete only when its real workflow, backend validation, authorization, persistence, error handling and relevant tests pass. A visual preview, committed schema or documentation alone does not mean the feature is production-ready.
