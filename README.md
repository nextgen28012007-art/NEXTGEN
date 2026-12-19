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
- Backend: PHP + Laravel (subject to hosting compatibility checks)
- Database: MySQL
- Frontend: HTML, CSS, JavaScript
- API: REST
- Source control: Git + GitHub

## Database\n- Initial MySQL identity schema: `database/mysql/001_identity_schema.sql`\n- Import and security guide: `database/README.md`\n- Schema only; no live database connection is configured yet.\n\n## Documentation
- [Platform architecture](docs/PLATFORM_ARCHITECTURE.md)
- [Verified implementation status](docs/IMPLEMENTATION_STATUS.md)

## Development and security principles
- Inspect existing files before changing them.
- Keep API keys and all production secrets server-side; never commit them.
- Enforce authorization, tenant ownership and usage limits on the server.
- Validate and safely handle uploaded files.
- Isolate user-submitted code execution from the main application.
- Verify payment status server-side before marking transactions paid.
- A feature is complete only after its backend, validation, persistence, error handling and tests work.

## Current status
The repository contains a dashboard frontend preview and an AI Chat frontend preview. The Laravel backend, database, authentication, other modules, admin workflows and payment integration are not yet implemented. See the implementation status document for the next milestone.
