# NEXTGEN architecture index

The detailed user journeys, navigation map, page placement, social interactions (posts, likes, comments, replies, shares), role boundaries, module workflows, route map, responsive rules and developer handoff checklist are maintained in **[PRODUCT_ARCHITECTURE_HANDOFF.md](PRODUCT_ARCHITECTURE_HANDOFF.md)**.

## Active implementation baseline
- Frontend: semantic HTML, CSS and JavaScript in the existing repository structure.
- Authentication and primary data source: Supabase Auth + PostgreSQL.
- Data access: Supabase client with publishable key in browser; RLS and trusted RPC/Edge Function boundaries for protected operations.
- Source control: GitHub.
- AI provider secrets and privileged database credentials remain server-side.
- Existing MySQL/Laravel/Tailwind notes elsewhere are historical/proposal material, not authorization to replace the active stack.

## Shared platform services
- Authentication, email verification, recovery, MFA and account settings.
- Explicit roles and permissions with backend enforcement.
- Ownership, audience, membership and business-tenant boundaries.
- Notifications, audit events, usage tracking and subscription entitlements.
- Private file storage, validation, retention and cleanup.
- Centralized error handling, rate limits and security monitoring.

## Delivery guardrails
- A designed page or placeholder is not a completed feature.
- Do not expose provider keys or Supabase service-role credentials in browser code or Git.
- Enforce authorization and ownership on every protected operation.
- Never execute user-submitted code on the main application server.
- Verify payment status through a trusted server-side process; a submitted TxID alone is not proof of payment.
- Do not apply live Supabase migrations/settings, merge or deploy production without the user's explicit approval.
- Group voice/video calling remains deferred until security/performance review and explicit authorization.
