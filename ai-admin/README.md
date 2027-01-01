# NEXTGEN Chairman AI Admin Console

A separate, mobile-first Chairman console for NEXTGEN. It does not modify or replace the existing User Panel or legacy Owner/Admin Panel.

## Implemented on this feature branch

- Mobile-first Chairman dashboard shell.
- Existing Supabase browser-safe publishable configuration.
- Chairman access check through the new Owner + verified-MFA guarded RPC.
- AI agent registry seeded with 12 planned executive and department roles.
- Chairman task creation and a read-only task board.
- Chairman-controlled role activation and pausing.
- A draft-only server-side task runner using the existing OpenAI/Gemini server environment variables, with Chairman + verified-MFA authorization.
- Approval decision records (approval/rejection only; no external action is executed).
- Executive report display.
- Private tables with RLS and Owner-only policies.
- Chairman audit events for task creation and approval decisions.
- GitHub Actions JavaScript syntax and required-file checks.

## Honest runtime status

The agents are registered in the private database. The Chairman can activate a role and queue a task. The new Edge Function source can generate a text-only draft through the existing server-side OpenAI/Gemini secrets and save a report, but the function and migration are not deployed. It has no tools for code editing, marketing publishing, customer messaging, payment operations, security changes or deployment. It cannot execute external actions.

The approval screen records a Chairman decision. It does not itself execute an external action. High-impact decisions remain reserved for the human Chairman.

## Required next stages

1. Apply the migration only to an isolated Supabase development branch and validate RLS/RPC behavior before any production migration.
2. Deploy the draft-only AI task runner after the database migration is tested. Verify existing OpenAI/Gemini Edge Function secrets before enabling AI role execution.
3. Add a role-scoped, read-only first tool set; keep financial, account, security, external publishing, code-write and deployment actions disabled pending explicit Chairman approvals and separate testing.
4. Add safe task claiming, retries, timeouts, usage limits, report persistence, audit trails and agent delegation boundaries.
5. Add integration tests for Owner/MFA denial, non-Owner denial, task creation, approval decisions, RLS isolation and failure handling.
6. Review CI results and obtain release authorization before merge or production deployment.

## Migration / deployment status

The SQL migration and Edge Function source are committed to this feature branch only. The migration has **not** been applied to the live Supabase project and the Edge Function has **not** been deployed. No production data/schema has been changed, and no production deployment has been run.
