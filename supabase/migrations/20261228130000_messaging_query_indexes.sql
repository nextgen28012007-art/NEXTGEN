-- NEXTGEN Messaging query-performance indexes.
-- Apply only through the reviewed Supabase migration workflow.
begin;

-- Supports sender-scoped message lookups and the chronological cursor
-- used by the Messaging history pagination query.
create index if not exists direct_messages_sender_created_idx
  on public.direct_messages (sender_id, created_at desc);

-- Match the exact ordering used by the client (created_at DESC, id DESC).
create index if not exists direct_messages_conversation_created_id_idx
  on public.direct_messages (conversation_id, created_at desc, id desc);

-- The new composite index covers the old two-column prefix index.
drop index if exists public.direct_messages_conversation_created_idx;

commit;
