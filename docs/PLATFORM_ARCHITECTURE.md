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

## Proposed implementation stack
- Application: Laravel (PHP), subject to compatibility checks on the existing hosting plan.
- Database: MySQL.
- Frontend: semantic HTML, CSS, JavaScript; Tailwind may be introduced consistently.
- API: versioned REST endpoints.
- Source control: GitHub private repository.
- AI: server-side provider adapters. Never send provider keys to browser code.

## Security baseline
- Store secrets only in server environment variables or a hosting secret manager.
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

All relationships, indexes, constraints, retention rules and migrations must be designed before production use. Do not treat this list as a ready database schema.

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
