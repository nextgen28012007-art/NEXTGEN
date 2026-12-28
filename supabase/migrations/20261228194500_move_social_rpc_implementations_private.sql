-- Move privileged social and messaging RPC implementations out of exposed public schema.
-- Public RPCs become SECURITY INVOKER wrappers; implementation functions live in private schema.

begin;
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to anon;
grant usage on schema private to authenticated;
create or replace function private.search_social_users_impl(p_query text)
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
         p.display_name,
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
       pg_catalog.strpos(pg_catalog.lower(coalesce(p.display_name, '')), pg_catalog.lower(pg_catalog.ltrim(pg_catalog.btrim(p_query), '@'))) > 0
       or pg_catalog.strpos(pg_catalog.lower(coalesce(p.username, '')), pg_catalog.lower(pg_catalog.ltrim(pg_catalog.btrim(p_query), '@'))) > 0
     )
     and not exists (
       select 1 from public.user_blocks b
        where (b.blocker_id = auth.uid() and b.blocked_id = p.id)
           or (b.blocker_id = p.id and b.blocked_id = auth.uid())
     )
   order by pg_catalog.lower(coalesce(p.display_name, p.username, ''))
   limit 20;
$$;

create or replace function private.list_social_people_impl(
  p_list text,
  p_limit integer default 50,
  p_offset integer default 0
)
returns table(user_id uuid, display_name text, username text, avatar_path text, connected_at timestamptz, is_following boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name, p.username, p.avatar_path, rel.connected_at,
         exists (select 1 from public.user_follows f
                  where f.follower_id = auth.uid() and f.following_id = p.id)
    from public.user_profiles p
    join lateral (
      select fr.created_at as connected_at
        from public.social_friend_requests fr
       where p_list = 'friends' and fr.status = 'accepted'
         and ((fr.requester_id = auth.uid() and fr.recipient_id = p.id)
           or (fr.requester_id = p.id and fr.recipient_id = auth.uid()))
      union all
      select f.created_at
        from public.user_follows f
       where p_list = 'followers' and f.follower_id = p.id and f.following_id = auth.uid()
      union all
      select f.created_at
        from public.user_follows f
       where p_list = 'following' and f.follower_id = auth.uid() and f.following_id = p.id
      union all
      select b.created_at
        from public.user_blocks b
       where p_list = 'blocked' and b.blocker_id = auth.uid() and b.blocked_id = p.id
    ) rel on true
   where auth.uid() is not null
   order by rel.connected_at desc
   limit least(greatest(coalesce(p_limit, 50), 1), 50)
   offset greatest(coalesce(p_offset, 0), 0);
$$;

create or replace function private.list_social_requests_impl(
  p_direction text,
  p_limit integer default 50,
  p_offset integer default 0
)
returns table(
  request_id uuid,
  user_id uuid,
  display_name text,
  username text,
  avatar_path text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select fr.id,
         p.id,
         p.display_name,
         p.username,
         p.avatar_path,
         fr.created_at
    from public.social_friend_requests fr
    join public.user_profiles p
      on p.id = case when p_direction = 'incoming' then fr.requester_id else fr.recipient_id end
   where auth.uid() is not null
     and fr.status = 'pending'
     and (
       (p_direction = 'incoming' and fr.recipient_id = auth.uid())
       or (p_direction = 'outgoing' and fr.requester_id = auth.uid())
     )
   order by fr.created_at desc
   limit least(greatest(coalesce(p_limit, 50), 1), 50)
   offset greatest(coalesce(p_offset, 0), 0);
$$;

create or replace function private.get_social_counts_impl()
returns table(friends bigint, incoming_requests bigint, followers bigint, following bigint, blocked bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*) from public.social_friend_requests fr
      where fr.status = 'accepted'
        and (fr.requester_id = auth.uid() or fr.recipient_id = auth.uid())),
    (select count(*) from public.social_friend_requests fr
      where fr.status = 'pending' and fr.recipient_id = auth.uid()),
    (select count(*) from public.user_follows f where f.following_id = auth.uid()),
    (select count(*) from public.user_follows f where f.follower_id = auth.uid()),
    (select count(*) from public.user_blocks b where b.blocker_id = auth.uid());
$$;

create or replace function private.create_direct_conversation_impl(p_target_user_id uuid)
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
    raise exception using errcode = '42501', message = 'Messaging is unavailable because a block is active.';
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
    insert into public.direct_conversations default values returning id into v_conversation_id;
    insert into public.direct_conversation_members(conversation_id, user_id)
    values (v_conversation_id, v_me), (v_conversation_id, p_target_user_id);
  end if;
  return v_conversation_id;
end;
$$;

create or replace function private.list_direct_conversations_impl()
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
      on other_member.conversation_id = mine.conversation_id and other_member.user_id <> auth.uid()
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

create or replace function private.search_direct_message_users_impl(p_query text)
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

create or replace function public.search_social_users(p_query text)
returns table(user_id uuid, display_name text, username text, avatar_path text, friendship_status text, is_following boolean, is_followed_by boolean)
language sql stable security invoker set search_path = ''
as $$ select * from private.search_social_users_impl(p_query); $$;

create or replace function public.list_social_people(p_list text, p_limit integer default 50, p_offset integer default 0)
returns table(user_id uuid, display_name text, username text, avatar_path text, connected_at timestamptz, is_following boolean)
language sql stable security invoker set search_path = ''
as $$ select * from private.list_social_people_impl(p_list,p_limit,p_offset); $$;

create or replace function public.list_social_requests(p_direction text, p_limit integer default 50, p_offset integer default 0)
returns table(request_id uuid, user_id uuid, display_name text, username text, avatar_path text, created_at timestamptz)
language sql stable security invoker set search_path = ''
as $$ select * from private.list_social_requests_impl(p_direction,p_limit,p_offset); $$;

create or replace function public.get_social_counts()
returns table(friends bigint, incoming_requests bigint, followers bigint, following bigint, blocked bigint)
language sql stable security invoker set search_path = ''
as $$ select * from private.get_social_counts_impl(); $$;

create or replace function public.create_direct_conversation(p_target_user_id uuid)
returns uuid
language sql security invoker set search_path = ''
as $$ select private.create_direct_conversation_impl(p_target_user_id); $$;

create or replace function public.list_direct_conversations()
returns table(conversation_id uuid, other_user_id uuid, display_name text, username text, last_message text, last_message_at timestamptz, unread_count bigint)
language sql stable security invoker set search_path = ''
as $$ select * from private.list_direct_conversations_impl(); $$;

create or replace function public.search_direct_message_users(p_query text)
returns table(user_id uuid, display_name text, username text)
language sql stable security invoker set search_path = ''
as $$ select * from private.search_direct_message_users_impl(p_query); $$;


revoke all on function private.search_social_users_impl(text) from public, anon;
revoke all on function private.list_social_people_impl(text,integer,integer) from public, anon;
revoke all on function private.list_social_requests_impl(text,integer,integer) from public, anon;
revoke all on function private.get_social_counts_impl() from public, anon;
revoke all on function private.create_direct_conversation_impl(uuid) from public, anon;
revoke all on function private.list_direct_conversations_impl() from public, anon;
revoke all on function private.search_direct_message_users_impl(text) from public, anon;
grant execute on function private.search_social_users_impl(text) to authenticated;
grant execute on function private.list_social_people_impl(text,integer,integer) to authenticated;
grant execute on function private.list_social_requests_impl(text,integer,integer) to authenticated;
grant execute on function private.get_social_counts_impl() to authenticated;
grant execute on function private.create_direct_conversation_impl(uuid) to authenticated;
grant execute on function private.list_direct_conversations_impl() to authenticated;
grant execute on function private.search_direct_message_users_impl(text) to authenticated;
revoke all on function public.search_social_users(text) from public, anon;
revoke all on function public.list_social_people(text,integer,integer) from public, anon;
revoke all on function public.list_social_requests(text,integer,integer) from public, anon;
revoke all on function public.get_social_counts() from public, anon;
revoke all on function public.create_direct_conversation(uuid) from public, anon;
revoke all on function public.list_direct_conversations() from public, anon;
revoke all on function public.search_direct_message_users(text) from public, anon;
grant execute on function public.search_social_users(text) to authenticated;
grant execute on function public.list_social_people(text,integer,integer) to authenticated;
grant execute on function public.list_social_requests(text,integer,integer) to authenticated;
grant execute on function public.get_social_counts() to authenticated;
grant execute on function public.create_direct_conversation(uuid) to authenticated;
grant execute on function public.list_direct_conversations() to authenticated;
grant execute on function public.search_direct_message_users(text) to authenticated;

commit;
