-- Cover the conversation_id foreign key used by retention cleanup and chat deletion.
create index if not exists ai_attachments_conversation_id_idx
  on public.ai_attachments (conversation_id)
  where conversation_id is not null;
