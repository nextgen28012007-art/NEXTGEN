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

## Active technology direction
- Primary database: Supabase PostgreSQL (project ref: `pmxplsuezcyxcvypvkmt`, Singapore region).
- Authentication: Supabase Auth (configuration and end-to-end email tests still pending).
- Frontend: HTML, CSS, JavaScript; Supabase publishable key only in browser configuration.
- Trusted server operations: Supabase Edge Functions or a separately secured backend; hosting compatibility will be checked later.
- Source control: Git + GitHub.

## Database foundation
- Live Supabase project is active and the identity/role/business foundation is applied.
- RLS is enabled on the seven private tables and `public.user_profiles`.
- Private schema access is revoked from `anon` and `authenticated`; private tables are granted to `service_role` only.
- A signup trigger creates a user's profile automatically.
- A guarded role-assignment RPC is available to authenticated users, but only an active Owner or a Super Admin with the explicit `roles.assign` grant can use it. Super Admin delegation is limited to Moderator/Member; Owner assignment is reserved for a controlled bootstrap.
- No Auth users or Owner account exist yet. Email delivery, frontend Auth connection and end-to-end tests are pending.
- Legacy MySQL/Firebase scaffolds are historical only and are not the active source of truth.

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
The repository contains interactive frontend previews and a live Supabase PostgreSQL identity/role foundation. The production frontend connection, user registration, email delivery, Owner bootstrap, module backends, AI provider integration, payment processing, automated tests and hosting deployment remain pending. See the implementation status document for the verified breakdown.
