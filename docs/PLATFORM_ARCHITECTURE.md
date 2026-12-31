> **SUPERSEDED — DO NOT USE FOR CURRENT DEVELOPMENT.** This is a historical proposal, not an active blueprint. Its old teal theme, Tools/Developer modules, global Dashboard, Admin Panel/role hierarchy, Laravel/MySQL steps, routes and schema plan conflict with later Owner-approved decisions. For current User Panel work start at [00 — Developer Start Here](00_DEVELOPER_START_HERE.md), then follow [Authoritative Architecture](ARCHITECTURE.md), [Architecture Decisions](ARCHITECTURE_DECISIONS.md) and the detailed current blueprints. Admin architecture remains deferred; this notice does not authorize new Admin design.

# NEXTGEN Platform Architecture

**Tagline:** One Platform. Endless Possibilities.  
**Audience:** Bangladesh and global users  
**Languages:** Bengali and English  
**Theme:** Modern Teal

## Brand tokens
- Background: #071C24
- Card: #102C35
- Primary: #13B8A6
- Accent: #35D5C5
- Text: #FFFFFF
- Secondary: #A8C5C9

## Product modules
1. NEXTGEN AI — chat, writing, learning, developer/business assistance, image workflows, file analysis.
2. NEXTGEN Tools — PDF, image, text, calculation, QR/barcode and utility tools.
3. NEXTGEN Business — stores, products, inventory, orders, customers, invoices and service-provider profiles.
4. NEXTGEN Education — courses, lessons, quizzes, exams, notes, tutors and progress.
5. NEXTGEN Design — templates, logo/poster/banner/social graphics and export.
6. NEXTGEN Developer — code workspace, preview, Python practice, JSON, API and SQL learning.
7. NEXTGEN Community — posts, groups, Q&A, follows, notifications and moderation.
8. Account & Dashboard — identity, profile, files, projects, courses, orders, preferences and privacy.
9. Admin Panel — role-based management, moderation, reports, settings and audit logs.
10. Payment System — plans, purchases, subscriptions, transaction records and verified refunds.


## Admin role hierarchy and access policy

NEXTGEN has four roles: three platform administration tiers and one business-scoped moderator role.

1. **Owner** — full platform access across all modules, configuration, users, payments, security and audit functions. Owner controls top-level role and permission assignment.
2. **Super Admin** — only the specific permissions and modules granted by the Owner. This role does not automatically receive unrestricted platform access and cannot perform Owner-only ownership or top-level security actions.
3. **Admin** — a narrower set of assigned operational permissions. Admin cannot grant themselves permissions or enter restricted Owner/Super Admin areas.
4. **Moderator (Business Tools only)** — access is limited to the Moderator's own business/store tenant and the business records explicitly permitted for that tenant (for example products, inventory, orders and customers). No access to another business's data or the platform-wide Admin Panel.

Authorization requirements for the future backend:
- Deny access by default and check permissions server-side on every protected route and record operation.
- Scope all business records to the authenticated user's business/store tenant; reject cross-tenant reads and writes.
- A Moderator must not be able to change tenant ownership, access global settings, view other stores, or manage platform users.
- Only Owner can grant or revoke Owner-level and Super Admin access. Super Admin/Admin delegation, if enabled, must be explicitly bounded by Owner-defined permissions.
- Users cannot modify their own role or permissions.
- Record role changes and sensitive administrative actions in tamper-resistant audit logs.
- UI visibility is not a security control; hiding a button must never replace backend authorization.
- Apply least privilege, session protection and periodic permission review.

The `admin/roles.html` page is connected to Supabase Auth and the guarded role/permission RPCs. Its controls are not the security boundary: database authorization is authoritative. Complete end-to-end testing and independent security review remain required.

## Active implementation stack
- Primary database: Supabase PostgreSQL (project ref `pmxplsuezcyxcvypvkmt`, Singapore).
- Authentication: Supabase Auth; email/password, verification and recovery must be configured and tested before launch.
- Frontend: semantic HTML, CSS and JavaScript. Browser code may use only the Supabase publishable key.
- Trusted API: Supabase Edge Functions and narrowly scoped PostgreSQL RPCs; a separate PHP/Laravel service may be added if the eventual hosting plan requires it.
- Source control: GitHub.
- AI: server-side provider adapters. Never send provider keys or the Supabase service-role key to browser code.
- Legacy MySQL/Firebase files are migration history/reference only; they are not the active platform database or authentication design.

## Security baseline
- Store secrets only in server environment variables or a hosting secret manager. Never place the Supabase service-role key in browser code or GitHub.
- Never commit .env or real API keys.
- Hash passwords with Laravel's supported password hashing.
- Validate requests and authorize every protected resource.
- Enforce tenant ownership for business stores and their records.
- Validate file type, size and ownership; use private storage and expiring download authorization.
- Do not execute user code on the application server. Any code runner needs a separately isolated sandbox.
- Verify payment gateway callbacks and transaction status on the server before changing payment state.
- Apply rate limits, CSRF protection, secure session cookies, audit logs and backups.

## Main route plan
- Public: /, /about, /help, /pricing, /terms, /privacy
- Auth: /register, /login, /forgot-password
- AI: /ai/chat, /ai/writing, /ai/learning, /ai/developer, /ai/business, /ai/image
- Tools: /tools, /tools/pdf, /tools/image, /tools/text, /tools/calculators
- Business: /business, /business/create-store, /business/dashboard
- Education: /education, /education/courses, /education/exams
- Design: /design, /design/editor
- Developer: /developer, /developer/playground
- Community: /community
- Account: /dashboard, /account/profile, /account/settings
- Admin: /admin
- Payments: /checkout, /billing, /transactions

## Core data model (initial)
users, roles, permissions, user_profiles, ai_conversations, ai_messages, ai_usage_logs, files, tool_usage_logs, stores, products, inventory, orders, order_items, customers, courses, lessons, enrollments, exams, questions, exam_attempts, designs, templates, developer_projects, community_posts, comments, groups, group_members, plans, subscriptions, payments, notifications, audit_logs.

The live Supabase project currently contains `public.user_profiles` and private role, permission, role-assignment, permission-grant, business-workspace, business-membership and audit-log tables. RLS is enabled on the private tables and user profiles. The private schema is not directly accessible to browser roles. A signup trigger creates profile rows, and the `public.assign_platform_role(uuid,text,text)` RPC enforces Owner/Super Admin delegation limits. No Auth user or Owner assignment exists yet. Legacy MySQL schema files are retained only as historical scaffolding and must not be imported as the active database.

## Delivery sequence
1. Foundation: hosting compatibility review, Laravel skeleton, database connection, environment config, authentication, roles, bilingual layout, dashboard and admin shell.
2. NEXTGEN Tools: build and test browser-safe tools first; add secure backend processing only where required.
3. NEXTGEN Education: course catalogue, lessons, quizzes, exams and progress.
4. NEXTGEN AI: provider adapters, chat persistence, usage limits, file analysis and remaining AI workspaces.
5. Business and Design: store tenancy, catalogues, orders, design workspace and exports.
6. Developer and Community: safe learning workspace, isolated execution design, posts, groups and moderation.
7. Payments: gateway integration, verification, subscription lifecycle and refunds.
8. Quality and launch: accessibility, responsive testing, security review, backups, monitoring and deployment.

## Completion rule
A feature is complete only when its UI, backend, validation, authorization, persistence (where applicable), error states and tests work. A visual preview or a placeholder is not a completed feature.
