# NEXTGEN Backend — Active Architecture and Developer Entry

**Status:** Supabase-native backend contract. This file replaces the obsolete Laravel/MySQL setup proposal previously documented here.

## Active backend

- Identity and sessions: Supabase Auth.
- Durable data: Supabase PostgreSQL.
- Data access: Supabase Data API (PostgREST), protected by grants and Row Level Security.
- Sensitive or multi-row operations: narrowly scoped PostgreSQL RPCs.
- Server-side provider integrations: Supabase Edge Functions.
- File storage: Supabase Storage with private buckets/object policies where required.
- Browser configuration: Supabase project URL and publishable key only.

There is no approved active Laravel/PHP + MySQL REST backend in the current product architecture. Do not create Laravel routes, import historical MySQL identity schemas, or build a parallel source of truth unless the Owner explicitly reverses the architecture decision.

## Required reading

1. [Developer Start Here](../docs/00_DEVELOPER_START_HERE.md)
2. [Supabase API Contract](API_CONTRACT.md)
3. [Authoritative Architecture](../docs/ARCHITECTURE.md)
4. [Architecture Decisions](../docs/ARCHITECTURE_DECISIONS.md)
5. [Data Lifecycle & Operations](../docs/DATA_LIFECYCLE_AND_OPERATIONS.md)
6. [Architecture Document Consistency Audit](../docs/ARCHITECTURE_DOCUMENT_CONSISTENCY_AUDIT.md)

## Developer requirements

- Use the authenticated Supabase identity; never accept browser-supplied owner IDs, roles or permissions as authority.
- Enforce access with PostgreSQL grants, RLS, constraints and guarded RPC/Edge Function logic.
- Keep service-role, AI-provider, payment, SMTP and signing secrets server-side.
- Use transactions for multi-row invariants and idempotency for retryable mutations.
- Reconcile migration source files with the actual migration history before proposing schema work. The repository contains historical SQL in more than one location; do not blindly replay it.
- The social block cooldown is directional: after A unblocks B, A cannot block B again for 16 hours. Enforce it in the database/backend.
- A TrxID is not settlement proof; subscription activation requires the approved trusted review/verification path.
- Do not implement deferred Admin/Owner/Super Admin/Admin/Moderator UI, routes or permissions in the User Panel.
- Do not claim an API, migration, secret, provider or production setting is live without current evidence.

## Canonical backend contract

See [API_CONTRACT.md](API_CONTRACT.md). It defines the supported Auth, Data API, RPC, Edge Function, payment and error behavior. If this README and the API contract appear to differ, the API contract plus the latest accepted Owner decision governs; record and resolve the discrepancy before implementation.

## Historical material

The `database/mysql/` directory and older Laravel/MySQL notes are retained as historical reference only. They are not the active backend and must not be imported or deployed as part of ordinary User Panel work.
