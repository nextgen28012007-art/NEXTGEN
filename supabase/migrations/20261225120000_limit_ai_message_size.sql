-- Bound AI message storage at the database layer so direct client inserts cannot bypass Edge Function checks.
alter table public.ai_messages
  add constraint ai_messages_content_size_limit
  check (char_length(content) <= 8000 and octet_length(content) <= 32000);
