-- NEXTGEN one-to-one user messaging.
-- Apply only after reviewing this migration in Supabase. This file is not executed by GitHub.

begin;

create table if not exists public.direct_conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.direct_conversation_members (
  conversation_id uuid not null references public.direct_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create index if not exists direct_conversation_members_user_idx
  on public.direct_conversation_members(user_id, conversation_id);

create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.direct_conversations(id) on delete cascade,
  sender_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists direct_messages_conversation_created_idx
  on public.direct_messages(conversation_id, created_at desc);

alter table public.direct_conversations enable row level security;
alter table public.direct_conversation_members enable row level security;
alter table public.direct_messages enable row level security;

revoke all on public.direct_conversations from anon, authenticated;
revoke all on public.direct_conversation_members from anon, authenticated;
revoke all on public.direct_messages from anon, authenticated;
grant select on public.direct_conversations to authenticated;
grant select on public.direct_conversation_members to authenticated;
grant select, insert on public.direct_messages to authenticated;

drop policy if exists direct_conversations_member_read on public.direct_conversations;
create policy direct_conversations_member_read
on public.direct_conversations for select to authenticated
using (exists (
  select 1 from public.direct_conversation_members m
  where m.conversation_id = id and m.user_id = (select auth.uid())
));

drop policy if exists direct_members_self_read on public.direct_conversation_members;
create policy direct_members_self_read
on public.direct_conversation_members for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists direct_messages_member_read on public.direct_messages;
create policy direct_messages_member_read
on public.direct_messages for select to authenticated
using (exists (
  select 1 from public.direct_conversation_members m
  where m.conversation_id = direct_messages.conversation_id
    and m.user_id = (select auth.uid())
));

drop policy if exists direct_messages_member_insert on public.direct_messages;
create policy direct_messages_member_insert
on public.direct_messages for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and char_length(body) between 1 and 4000
  and exists (
    select 1 from public.direct_conversation_members m
    where m.conversation_id = direct_messages.conversation_id
      and m.user_id = (select auth.uid())
  )
);

create or replace function public.search_direct_message_users(p_query text)
returns table(user_id uuid, display_name text, username text)
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select p.id,
         coalesce(nullif(p.display_name, ''), nullif(p.username, ''), 'NEXTGEN user'),
         p.username
    from public.user_profiles p
   where auth.uid() is not null
     and p.id <> auth.uid()
     and length(trim(coalesce(p_query, ''))) between 2 and 40
     and (
       coalesce(p.display_name, '') ilike '%' || trim(p_query) || '%'
       or coalesce(p.username, '') ilike '%' || trim(p_query) || '%'
     )
   order by coalesce(p.display_name, p.username)
   limit 20;
$$;

create or replace function public.create_direct_conversation(p_target_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_me uuid := auth.uid();
  v_conversation_id uuid;
  v_pair_key text;
begin
  if v_me is null then raise exception 'Authentication required'; end if;
  if p_target_user_id is null or p_target_user_id = v_me then
    raise exception 'Choose another NEXTGEN user';
  end if;
  if not exists (select 1 from auth.users u where u.id = p_target_user_id) then
    raise exception 'User not found';
  end if;

  v_pair_key := least(v_me::text, p_target_user_id::text) || ':' ||
                greatest(v_me::text, p_target_user_id::text);
  perform pg_advisory_xact_lock(hashtextextended(v_pair_key, 0));

  select m1.conversation_id into v_conversation_id
    from public.direct_conversation_members m1
    join public.direct_conversation_members m2
      on m2.conversation_id = m1.conversation_id
   where m1.user_id = v_me and m2.user_id = p_target_user_id
     and (select count(*) from public.direct_conversation_members mx
           where mx.conversation_id = m1.conversation_id) = 2
   limit 1;

  if v_conversation_id is null then
    insert into public.direct_conversations default values
      returning id into v_conversation_id;
    insert into public.direct_conversation_members(conversation_id, user_id)
    values (v_conversation_id, v_me), (v_conversation_id, p_target_user_id);
  end if;
  return v_conversation_id;
end;
$$;

create or replace function public.list_direct_conversations()
returns table(
  conversation_id uuid,
  other_user_id uuid,
  display_name text,
  username text,
  last_message text,
  last_message_at timestamptz
)
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select c.id,
         other_member.user_id,
         coalesce(nullif(p.display_name, ''), nullif(p.username, ''), 'NEXTGEN user'),
         p.username,
         latest.body,
         coalesce(latest.created_at, c.created_at)
    from public.direct_conversations c
    join public.direct_conversation_members mine
      on mine.conversation_id = c.id and mine.user_id = auth.uid()
    join public.direct_conversation_members other_member
      on other_member.conversation_id = c.id and other_member.user_id <> auth.uid()
    join public.user_profiles p on p.id = other_member.user_id
    left join lateral (
      select dm.body, dm.created_at
        from public.direct_messages dm
       where dm.conversation_id = c.id
       order by dm.created_at desc
       limit 1
    ) latest on true
   where auth.uid() is not null
   order by coalesce(latest.created_at, c.created_at) desc;
$$;

revoke all on function public.search_direct_message_users(text) from public, anon;
revoke all on function public.create_direct_conversation(uuid) from public, anon;
revoke all on function public.list_direct_conversations() from public, anon;
grant execute on function public.search_direct_message_users(text) to authenticated;
grant execute on function public.create_direct_conversation(uuid) to authenticated;
grant execute on function public.list_direct_conversations() to authenticated;

-- Enable Realtime delivery when the standard Supabase publication exists.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public' and tablename = 'direct_messages'
     ) then
    alter publication supabase_realtime add table public.direct_messages;
  end if;
end $$;

commit;
