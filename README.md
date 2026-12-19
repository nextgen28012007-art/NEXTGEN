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

## Platform modules
1. NEXTGEN AI
2. NEXTGEN Tools
3. NEXTGEN Business
4. NEXTGEN Education
5. NEXTGEN Design
6. NEXTGEN Developer
7. NEXTGEN Community
8. Account & Dashboard (User Panel)
9. Admin Panel
10. Payment System

The User Panel and Admin Panel are separate experiences and separate route groups.

## Active stack
- Supabase PostgreSQL + Supabase Auth (project ref: `pmxplsuezcyxcvypvkmt`, Singapore region).
- Static HTML/CSS/JavaScript frontend.
- Browser uses the Supabase project URL and a publishable key only.
- Private database operations are exposed through narrowly scoped, server-authorized RPCs.
- Hosting/deployment is deferred until the hosting details are supplied and reviewed.

## Verified identity and authorization foundation
- `public.user_profiles` plus private roles, permissions, role assignments, permission grants, business workspaces/memberships and audit logs.
- RLS enabled on all seven private tables and on `public.user_profiles`; direct browser access to the private schema is denied.
- Signup trigger creates a profile for each new Auth user.
- One confirmed Auth account has been bootstrapped as the single active Owner. The Owner bootstrap is recorded in the audit log.
- `assign_platform_role` enforces Owner/Super Admin delegation limits; Owner cannot be assigned or revoked through the ordinary role RPC.
- `assign_user_permission` allows only the Owner to delegate explicit permission grants.
- `owner_admin_snapshot` returns dashboard data only after checking the caller's active Owner assignment. It is not executable by anon.
- Admin UI is committed under `admin/`: Owner dashboard, role/permission management and responsive styles. User Panel remains under `account/`.

## Current Admin UI setup
- `admin/config.js` contains the project URL and public publishable key. Publishable keys are intended for browser clients; never add service-role or secret keys to frontend files.
- Owner signs in with the verified Supabase Auth account.
- Dashboard data is loaded from the Owner-guarded snapshot RPC.
- Role changes call the guarded role RPC; permission changes call the Owner-only permission RPC.
- The dashboard lists at most the latest 100 users and 20 audit events.

## Important limitations
- A working Owner console does not mean the whole platform is production-ready.
- Auth email delivery/password recovery, complete frontend User Panel integration, module APIs, tenant-scoped business operations, payment processing, automated browser tests, independent security review and hosting deployment remain outstanding.
- The Owner dashboard's SECURITY DEFINER RPC is guarded by `auth.uid()` and an active Owner check, but Supabase Security Advisor flags authenticated SECURITY DEFINER functions for review. Do not dismiss that warning without a separate security review.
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
- Scope business records to their owning workspace; Moderator access must never cross business tenants.
- Record sensitive role and permission changes in audit logs.
- Verify payment status server-side before changing transaction state.
- Isolate untrusted code execution from the main application.
- A feature is complete only after its workflow, backend validation, authorization, persistence, error handling and tests pass.
