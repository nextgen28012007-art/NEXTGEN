-- Conversation data is session-scoped. Explicit exit deletes immediately;
-- inactivity cleanup is the fallback when a tab/app is killed unexpectedly.
alter table public.ai_conversations
  add column if not exists last_activity_at timestamptz not null default now(),
  add column if not exists expires_at timestamptz not null default (now() + interval '30 minutes');

create index if not exists ai_conversations_expiry_idx
  on public.ai_conversations (expires_at);

create or replace function public.refresh_ai_conversation_expiry()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  update public.ai_conversations
     set last_activity_at = now(),
         expires_at = now() + interval '30 minutes',
         updated_at = now()
   where id = new.conversation_id
     and user_id = new.user_id;
  return new;
end;
$$;

drop trigger if exists ai_messages_refresh_conversation_expiry on public.ai_messages;
create trigger ai_messages_refresh_conversation_expiry
after insert on public.ai_messages
for each row execute function public.refresh_ai_conversation_expiry();

comment on column public.ai_conversations.expires_at is
  'Session lease; conversation is eligible for deletion after 30 minutes without activity.';
comment on column public.ai_conversations.last_activity_at is
  'Last message or explicit client heartbeat for this temporary AI conversation.';
