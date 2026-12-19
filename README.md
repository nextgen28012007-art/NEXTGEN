# NEXTGEN

**One Platform. Endless Possibilities.**

NEXTGEN is a planned bilingual (বাংলা + English), responsive digital platform for Bangladesh and a global audience.

## Brand
- Theme: Modern Teal
- Background: #071C24
- Cards: #102C35
- Primary: #13B8A6
- Accent: #35D5C5
- Text: #FFFFFF
- Secondary text: #A8C5C9

## Modules
1. NEXTGEN AI
2. NEXTGEN Tools
3. NEXTGEN Business
4. NEXTGEN Education
5. NEXTGEN Design
6. NEXTGEN Developer
7. NEXTGEN Community
8. Account & Dashboard
9. Admin Panel
10. Payment System

## Proposed technology
- Backend: PHP + Laravel (pending hosting compatibility check)
- Database: MySQL
- Frontend: HTML, CSS, JavaScript
- API: REST
- Source control: Git + GitHub

## Database foundation
- Initial MySQL identity schema: `database/mysql/001_identity_schema.sql`
- Import and security guide: `database/README.md`
- The schema is committed to GitHub but has **not** been imported into a live hosting database.
- Registration, login, verification email and password reset are **not connected** to a backend yet.

## Documentation
- [Platform architecture](docs/PLATFORM_ARCHITECTURE.md)
- [Verified implementation status](docs/IMPLEMENTATION_STATUS.md)
- [Backend readiness and hosting checklist](backend/README.md)
- [Identity API contract](backend/API_CONTRACT.md)
- [Find the hosting control panel](docs/HOSTING_DISCOVERY_GUIDE.md)

## Development and security principles
- Inspect existing files before changing them.
- Keep API keys and all production secrets server-side; never commit them.
- Enforce authorization, tenant ownership and usage limits on the server.
- Validate and safely handle uploaded files.
- Isolate user-submitted code execution from the main application.
- Verify payment status server-side before marking transactions paid.
- A feature is complete only after its backend, validation, persistence, error handling and tests work.

## Current status
The repository contains the platform frontend pages and an initial MySQL identity schema. The live database, backend/API, real authentication, email delivery, AI provider integration, module workflows, admin operations, payment integration and hosting deployment remain pending. See the implementation status document for the verified breakdown.
