# NEXTGEN

**One Platform. Endless Possibilities.**

NEXTGEN is a bilingual (বাংলা + English) digital platform planned for Bangladesh and a global audience.

## Brand
- Theme: Modern Teal
- Background: #071C24
- Cards: #102C35
- Primary: #13B8A6
- Accent: #35D5C5
- Text: #FFFFFF
- Secondary text: #A8C5C9

## Current application scope
1. NEXTGEN AI
2. NEXTGEN Business
3. NEXTGEN Education
4. NEXTGEN Design
5. NEXTGEN Community
6. Account and ordinary User Panel
7. Payment System

**Administration UI is deferred and is not part of the current User Panel or current application navigation.** Owner Panel, Super Admin, Admin and Moderator screens/routes must not be added unless the Owner explicitly requests that work again.

## Active stack
- Supabase PostgreSQL + Supabase Auth (project ref: `pmxplsuezcyxcvypvkmt`, Singapore region).
- Static HTML/CSS/JavaScript frontend.
- Browser uses the Supabase project URL and a publishable key only.
- Private database operations are exposed through narrowly scoped, server-authorized RPCs.
- Hosting/deployment is deferred until the hosting details are supplied and reviewed.

## Identity and authorization foundation
- `public.user_profiles` plus private roles, permissions, role assignments, permission grants, business workspaces/memberships and audit logs exist as backend groundwork.
- RLS is enabled on the private authorization tables; direct browser access to the private schema is denied.
- Signup trigger creates a profile for each new Auth user.
- Existing role/permission RPCs and Owner-related database objects are backend-only groundwork. They do not authorize exposing an Admin/Owner UI or adding administrative navigation to the User Panel.
- Do not modify or expose these backend objects as part of the Admin UI deferral task.

## Admin UI status
- The Admin UI pages, scripts and styles have been removed from the `chore/defer-admin-panel` branch.
- `admin/config.js` is retained only as shared public Supabase browser configuration because existing ordinary application pages load it. It is not an Admin Panel page or authorization feature.
- Do not recreate Admin, Owner, Super Admin or Moderator screens, routes, menus or blueprints until the Owner explicitly requests them.

## Important limitations
- Removing the Admin UI does not make the whole platform production-ready.
- Auth email delivery/password recovery, complete frontend User Panel integration, module APIs, tenant-scoped business operations, payment processing, automated browser tests, independent security review and hosting deployment remain outstanding.
- Private tables intentionally have RLS enabled with no direct client policies; access is through trusted, narrowly scoped functions.
- Legacy MySQL and Firebase files are historical only; do not configure them as the active backend.

## Documentation
- [Platform architecture](docs/PLATFORM_ARCHITECTURE.md)
- [Implementation status](docs/IMPLEMENTATION_STATUS.md)
- [Supabase setup](docs/SUPABASE_SETUP.md)
- [Backend readiness](backend/README.md)

## Security principles
- Deny access by default and enforce authorization in the database/server, not only in the UI.
- Never expose service-role or secret keys to browser code or GitHub.
- Scope business records to their owning workspace.
- Verify payment status server-side before changing transaction state.
- Isolate untrusted code execution from the main application.
- A feature is complete only after its workflow, backend validation, authorization, persistence, error handling and tests pass.
