# NEXTGEN Chairman AI Admin Console

A separate, mobile-first Chairman console for NEXTGEN. It does not modify or replace the existing User Panel or legacy Owner/Admin Panel.

## Implemented on this feature branch

- Mobile-first Chairman dashboard shell.
- Existing Supabase browser-safe publishable configuration.
- Chairman access check through the new Owner + verified-MFA guarded RPC.
- AI agent registry seeded with 12 planned executive and department roles.
- Chairman task creation and a read-only task board.
- Approval decision records (approval/rejection only; no external action is executed).
- Executive report display.
- Private tables with RLS and Owner-only policies.
- Chairman audit events for task creation and approval decisions.
- GitHub Actions JavaScript syntax and required-file checks.

## Honest runtime status

The agents are **registered as planned**, not yet active autonomous employees. Task creation stores work in the database queue. No AI provider call, scheduled worker, agent-to-agent delegation, code editing, marketing publishing, customer messaging, payment operation, or deployment is performed by this foundation.

The approval screen records a Chairman decision. It does not itself execute an external action. High-impact decisions remain reserved for the human Chairman.

## Required next stages

1. Apply the migration only to an isolated Supabase development branch and validate RLS/RPC behavior before any production migration.
2. Add a server-side AI task runner using provider secrets stored only in Supabase Edge Function secrets. Verify which provider/model credentials are configured before selecting a provider.
3. Add a role-scoped, read-only first tool set; keep financial, account, security, external publishing, code-write and deployment actions disabled pending explicit Chairman approvals and separate testing.
4. Add safe task claiming, retries, timeouts, usage limits, report persistence, audit trails and agent delegation boundaries.
5. Add integration tests for Owner/MFA denial, non-Owner denial, task creation, approval decisions, RLS isolation and failure handling.
6. Review CI results and obtain release authorization before merge or production deployment.

## Migration / deployment status

The SQL migration is committed to this feature branch only. It has **not** been applied to the live Supabase project. No Edge Function has been deployed, no production data/schema has been changed, and no production deployment has been run.
