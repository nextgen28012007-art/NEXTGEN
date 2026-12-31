-- NEXTGEN messaging completion and Friends directory pagination.
-- Review/apply only through an Owner-approved Supabase migration workflow.

begin;

-- A paginated, block-aware People search for the Friends page.
create or replace function public.search_social_users_page(
  p_query text,
  p_limit integer default 20,
  p_offset integer default 0
)
returns table(
  user_id uuid,
  display_name text,
  username text,
  avatar_path text,
  friendship_status text,
  is_following boolean,
  is_followed_by boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id,
         coalesce(nullif(p.display_name, ''), nullif(p.username, ''), 'NEXTGEN Member'),
         p.username,
         p.avatar_path,
         case
           when exists (
             select 1 from public.social_friend_requests fr
              where fr.status = 'accepted'
                and ((fr.requester_id = auth.uid() and fr.recipient_id = p.id)
                  or (fr.requester_id = p.id and fr.recipient_id = auth.uid()))
           ) then 'friends'
           when exists (
             select 1 from public.social_friend_requests fr
              where fr.status = 'pending' and fr.requester_id = auth.uid()
                and fr.recipient_id = p.id
           ) then 'request_sent'
           when exists (
             select 1 from public.social_friend_requests fr
              where fr.status = 'pending' and fr.requester_id = p.id
                and fr.recipient_id = auth.uid()
           ) then 'request_received'
           else 'none'
         end,
         exists (select 1 from public.user_follows f
                  where f.follower_id = auth.uid() and f.following_id = p.id),
         exists (select 1 from public.user_follows f
                  where f.follower_id = p.id and f.following_id = auth.uid())
    from public.user_profiles p
   where auth.uid() is not null
     and p.id <> auth.uid()
     and length(pg_catalog.ltrim(pg_catalog.btrim(coalesce(p_query, '')), '@')) between 2 and 40
     and (
       pg_catalog.strpos(pg_catalog.lower(coalesce(p.display_name, '')),
         pg_catalog.lower(pg_catalog.ltrim(pg_catalog.btrim(p_query), '@'))) > 0
       or pg_catalog.strpos(pg_catalog.lower(coalesce(p.username, '')),
         pg_catalog.lower(pg_catalog.ltrim(pg_catalog.btrim(p_query), '@'))) > 0
     )
     and not private.has_social_block(auth.uid(), p.id)
   order by pg_catalog.lower(coalesce(p.display_name, p.username, '')), p.id
   limit least(greatest(coalesce(p_limit, 20), 1), 50)
   offset greatest(coalesce(p_offset, 0), 0);
$$;
revoke all on function public.search_social_users_page(text, integer, integer) from public, anon;
grant execute on function public.search_social_users_page(text, integer, integer) to authenticated;

-- Message reports are private to the reporter and the moderation workflow;
-- normal users can only submit/read their own reports.
create table if not exists public.direct_message_reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.direct_messages(id) on delete cascade,
  conversation_id uuid not null references public.direct_conversations(id) on delete cascade,
  reporter_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  reason text not null check (reason in ('spam','harassment','hate','threats','other')),
  details text not null default '' check (char_length(details) <= 1000),
  created_at timestamptz not null default now(),
  constraint direct_message_reports_one_per_reporter unique (message_id, reporter_id)
);
create index if not exists direct_message_reports_created_idx
  on public.direct_message_reports(created_at desc);
alter table public.direct_message_reports enable row level security;
revoke all on public.direct_message_reports from anon, authenticated;
grant select, insert on public.direct_message_reports to authenticated;
drop policy if exists direct_message_reports_reporter_read on public.direct_message_reports;
create policy direct_message_reports_reporter_read
on public.direct_message_reports for select to authenticated
using (reporter_id = (select auth.uid()));
drop policy if exists direct_message_reports_member_submit on public.direct_message_reports;
create policy direct_message_reports_member_submit
on public.direct_message_reports for insert to authenticated
with check (
  reporter_id = (select auth.uid())
  and exists (
    select 1 from public.direct_messages dm
    join public.direct_conversation_members mine
      on mine.conversation_id = dm.conversation_id
     and mine.user_id = (select auth.uid())
    where dm.id = message_id
      and dm.conversation_id = direct_message_reports.conversation_id
      and dm.sender_id <> (select auth.uid())
  )
);

-- A block must prevent new message sends even if a conversation already exists.
drop policy if exists direct_messages_member_insert on public.direct_messages;
create policy direct_messages_member_insert
on public.direct_messages for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and char_length(btrim(body)) between 1 and 4000
  and exists (
    select 1 from public.direct_conversation_members mine
    join public.direct_conversation_members other_member
      on other_member.conversation_id = mine.conversation_id
     and other_member.user_id <> (select auth.uid())
    where mine.conversation_id = direct_messages.conversation_id
      and mine.user_id = (select auth.uid())
      and not private.has_social_block((select auth.uid()), other_member.user_id)
  )
);


-- Prevent opening or retaining access to a direct conversation across a block.
create or replace function public.create_direct_conversation(p_target_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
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
  if not exists (select 1 from public.user_profiles p where p.id = p_target_user_id) then
    raise exception 'NEXTGEN user not found';
  end if;
  if private.has_social_block(v_me, p_target_user_id) then
    raise exception 'This conversation is not available';
  end if;

  v_pair_key := least(v_me::text, p_target_user_id::text) || ':' ||
                greatest(v_me::text, p_target_user_id::text);
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_pair_key, 0));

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
revoke all on function public.create_direct_conversation(uuid) from public, anon;
grant execute on function public.create_direct_conversation(uuid) to authenticated;

drop policy if exists direct_messages_member_read on public.direct_messages;
create policy direct_messages_member_read
on public.direct_messages for select to authenticated
using (
  exists (
    select 1
      from public.direct_conversation_members mine
      join public.direct_conversation_members other_member
        on other_member.conversation_id = mine.conversation_id
       and other_member.user_id <> (select auth.uid())
     where mine.conversation_id = direct_messages.conversation_id
       and mine.user_id = (select auth.uid())
       and not private.has_social_block((select auth.uid()), other_member.user_id)
  )
);


commit;
