-- NEXTGEN Messaging read state, unread counters, and block-aware discovery.
-- This migration is committed for review only; do not apply to production without Owner approval.

begin;

create table if not exists public.direct_conversation_reads (
  conversation_id uuid not null references public.direct_conversations(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create index if not exists direct_conversation_reads_user_idx
  on public.direct_conversation_reads(user_id, conversation_id);
alter table public.direct_conversation_reads enable row level security;
revoke all on public.direct_conversation_reads from anon, authenticated;
grant select, insert, update on public.direct_conversation_reads to authenticated;
drop policy if exists direct_conversation_reads_owner_select on public.direct_conversation_reads;
create policy direct_conversation_reads_owner_select
on public.direct_conversation_reads for select to authenticated
using (user_id = (select auth.uid()));
drop policy if exists direct_conversation_reads_owner_insert on public.direct_conversation_reads;
create policy direct_conversation_reads_owner_insert
on public.direct_conversation_reads for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.direct_conversation_members m
    where m.conversation_id = direct_conversation_reads.conversation_id
      and m.user_id = (select auth.uid())
  )
);
drop policy if exists direct_conversation_reads_owner_update on public.direct_conversation_reads;
create policy direct_conversation_reads_owner_update
on public.direct_conversation_reads for update to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.direct_conversation_members m
    where m.conversation_id = direct_conversation_reads.conversation_id
      and m.user_id = (select auth.uid())
  )
);

create or replace function public.search_direct_message_users(p_query text)
returns table(user_id uuid, display_name text, username text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id,
         coalesce(nullif(p.display_name, ''), nullif(p.username, ''), 'NEXTGEN user'),
         p.username
    from public.user_profiles p
   where auth.uid() is not null
     and p.id <> auth.uid()
     and length(trim(coalesce(p_query, ''))) between 2 and 40
     and not private.has_social_block(auth.uid(), p.id)
     and (
       position(lower(trim(p_query)) in lower(coalesce(p.display_name, ''))) > 0
       or position(lower(trim(p_query)) in lower(coalesce(p.username, ''))) > 0
     )
   order by coalesce(p.display_name, p.username)
   limit 20;
$$;
revoke all on function public.search_direct_message_users(text) from public, anon;
grant execute on function public.search_direct_message_users(text) to authenticated;

drop function if exists public.list_direct_conversations();
create function public.list_direct_conversations()
returns table(
  conversation_id uuid,
  other_user_id uuid,
  display_name text,
  username text,
  last_message text,
  last_message_at timestamptz,
  unread_count bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id,
         other_member.user_id,
         coalesce(nullif(p.display_name, ''), nullif(p.username, ''), 'NEXTGEN user'),
         p.username,
         latest.body,
         coalesce(latest.created_at, c.created_at),
         (
           select count(*)::bigint
             from public.direct_messages unread
            where unread.conversation_id = c.id
              and unread.sender_id <> auth.uid()
              and unread.created_at > coalesce(read_state.last_read_at, '-infinity'::timestamptz)
         )
    from public.direct_conversations c
    join public.direct_conversation_members mine
      on mine.conversation_id = c.id and mine.user_id = auth.uid()
    join public.direct_conversation_members other_member
      on other_member.conversation_id = c.id and other_member.user_id <> auth.uid()
    join public.user_profiles p on p.id = other_member.user_id
    left join public.direct_conversation_reads read_state
      on read_state.conversation_id = c.id and read_state.user_id = auth.uid()
    left join lateral (
      select dm.body, dm.created_at
        from public.direct_messages dm
       where dm.conversation_id = c.id
       order by dm.created_at desc, dm.id desc
       limit 1
    ) latest on true
   where auth.uid() is not null
     and not private.has_social_block(auth.uid(), other_member.user_id)
   order by coalesce(latest.created_at, c.created_at) desc;
$$;
revoke all on function public.list_direct_conversations() from public, anon;
grant execute on function public.list_direct_conversations() to authenticated;

create or replace function private.notify_direct_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_recipient uuid;
  v_name text;
begin
  select m.user_id into v_recipient
    from public.direct_conversation_members m
   where m.conversation_id = new.conversation_id
     and m.user_id <> new.sender_id
   limit 1;
  if v_recipient is not null
     and not private.has_social_block(new.sender_id, v_recipient) then
    select coalesce(nullif(display_name,''), nullif(username,''), 'A NEXTGEN user')
      into v_name from public.user_profiles where id = new.sender_id;
    perform private.emit_social_notification(
      v_recipient, 'New message', v_name || ' sent you a message.'
    );
  end if;
  return new;
end;
$$;
revoke all on function private.notify_direct_message() from public, anon, authenticated;
drop trigger if exists direct_message_social_notification on public.direct_messages;
create trigger direct_message_social_notification
after insert on public.direct_messages
for each row execute function private.notify_direct_message();

commit;
