# NEXTGEN Chairman AI Admin Console

This is a new, isolated, mobile-first Chairman console. It does not replace or modify the existing `admin/` Owner console or the User Panel.

## Current scope in this branch

- Secure Supabase sign-in using the existing NEXTGEN authentication flow.
- Server-side Owner verification through the existing `owner_admin_snapshot` RPC.
- Mobile-first Chairman dashboard shell.
- Planned AI executive and department role directory.
- Explicit display that AI runtime, agent persistence, approval workflow and executive reporting are not connected yet.
- Chairman authority policy: major decisions remain approval-gated.

## Important: not yet an operational AI workforce

The role cards are a directory of planned roles, not active AI agents. This branch does not yet create or execute AI agents, make LLM calls, manage tasks, or persist approval records. Those require a separate server-side orchestration layer, database schema/RLS/RPCs, provider secrets and tests. Provider secrets must never be placed in browser files.

## Required next implementation stages

1. Add private database tables and Owner-only RPCs for agent definitions, tasks, reports, approval requests and audit events.
2. Build server-side agent orchestration and role-specific tool permissions.
3. Connect a supported LLM provider using server-side secrets only. Existing AI provider secrets cannot be read from the repository; their live configuration must be verified in Supabase.
4. Enforce mandatory Chairman approval for strategy, budget, personnel, contracts, sensitive security changes and production deployment.
5. Add audit trails, idempotency, rate limits, safe failure handling and agent-to-agent delegation limits.
6. Add integration and authorization tests before any merge or production deployment.

No database migration, Supabase function deployment, merge or production deployment is performed by this UI foundation commit.
