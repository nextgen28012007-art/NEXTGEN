-- NEXTGEN Friends and Social Graph.
-- Adds friend requests, accepted friendships, follows, and user blocks.
-- Apply only after review; this file does not change the live database by itself.

begin;

create table if not exists public.social_friend_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending','accepted','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  pair_low uuid generated always as (least(requester_id, recipient_id)) stored,
  pair_high uuid generated always as (greatest(requester_id, recipient_id)) stored,
  constraint social_friend_requests_no_self check (requester_id <> recipient_id)
);

create unique index if not exists social_friend_requests_active_pair_uidx
  on public.social_friend_requests(pair_low, pair_high)
  where status in ('pending','accepted');
create index if not exists social_friend_requests_recipient_status_created_idx
  on public.social_friend_requests(recipient_id, status, created_at desc);
create index if not exists social_friend_requests_requester_status_created_idx
  on public.social_friend_requests(requester_id, status, created_at desc);

create table if not exists public.user_follows (
  follower_id uuid not null references auth.users(id) on delete cascade,
  following_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint user_follows_no_self check (follower_id <> following_id)
);
create index if not exists user_follows_following_created_idx
  on public.user_follows(following_id, created_at desc);
create index if not exists user_follows_follower_created_idx
  on public.user_follows(follower_id, created_at desc);

create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint user_blocks_no_self check (blocker_id <> blocked_id)
);
create index if not exists user_blocks_blocked_idx on public.user_blocks(blocked_id, blocker_id);

alter table public.social_friend_requests enable row level security;
alter table public.user_follows enable row level security;
alter table public.user_blocks enable row level security;

revoke all on public.social_friend_requests from anon, authenticated;
revoke all on public.user_follows from anon, authenticated;
revoke all on public.user_blocks from anon, authenticated;

grant select, delete on public.social_friend_requests to authenticated;
grant insert (requester_id, recipient_id) on public.social_friend_requests to authenticated;
grant update (status) on public.social_friend_requests to authenticated;

grant select, insert, delete on public.user_follows to authenticated;
grant select, insert, delete on public.user_blocks to authenticated;

drop policy if exists social_friend_requests_participant_read on public.social_friend_requests;
create policy social_friend_requests_participant_read
on public.social_friend_requests for select to authenticated
using (requester_id = (select auth.uid()) or recipient_id = (select auth.uid()));

drop policy if exists social_friend_requests_sender_create on public.social_friend_requests;
create policy social_friend_requests_sender_create
on public.social_friend_requests for insert to authenticated
with check (
  requester_id = (select auth.uid())
  and recipient_id <> (select auth.uid())
  and not exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = (select auth.uid()) and b.blocked_id = recipient_id)
       or (b.blocker_id = recipient_id and b.blocked_id = (select auth.uid()))
  )
);

drop policy if exists social_friend_requests_recipient_respond on public.social_friend_requests;
create policy social_friend_requests_recipient_respond
on public.social_friend_requests for update to authenticated
using (recipient_id = (select auth.uid()) and status = 'pending')
with check (recipient_id = (select auth.uid()) and status in ('accepted','rejected'));

drop policy if exists social_friend_requests_cancel_or_unfriend on public.social_friend_requests;
create policy social_friend_requests_cancel_or_unfriend
on public.social_friend_requests for delete to authenticated
using (
  (requester_id = (select auth.uid()) and status = 'pending')
  or (status = 'accepted' and (requester_id = (select auth.uid()) or recipient_id = (select auth.uid())))
);

drop policy if exists user_follows_authenticated_read on public.user_follows;
create policy user_follows_authenticated_read
on public.user_follows for select to authenticated
using (
  follower_id = (select auth.uid())
  or following_id = (select auth.uid())
);

drop policy if exists user_follows_self_create on public.user_follows;
create policy user_follows_self_create
on public.user_follows for insert to authenticated
with check (
  follower_id = (select auth.uid())
  and following_id <> (select auth.uid())
  and not exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = (select auth.uid()) and b.blocked_id = following_id)
       or (b.blocker_id = following_id and b.blocked_id = (select auth.uid()))
  )
);

drop policy if exists user_follows_self_delete on public.user_follows;
create policy user_follows_self_delete
on public.user_follows for delete to authenticated
using (follower_id = (select auth.uid()));

drop policy if exists user_blocks_owner_read on public.user_blocks;
create policy user_blocks_owner_read
on public.user_blocks for select to authenticated
using (blocker_id = (select auth.uid()));

drop policy if exists user_blocks_owner_create on public.user_blocks;
create policy user_blocks_owner_create
on public.user_blocks for insert to authenticated
with check (blocker_id = (select auth.uid()) and blocked_id <> (select auth.uid()));

drop policy if exists user_blocks_owner_delete on public.user_blocks;
create policy user_blocks_owner_delete
on public.user_blocks for delete to authenticated
using (blocker_id = (select auth.uid()));

-- Blocking removes existing follows and friendship/request edges in both directions.
create or replace function public.prevent_blocked_social_edge()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_first uuid;
  v_second uuid;
begin
  if tg_table_name = 'social_friend_requests' then
    v_first := new.requester_id;
    v_second := new.recipient_id;
  else
    v_first := new.follower_id;
    v_second := new.following_id;
  end if;

  if exists (
    select 1 from public.user_blocks b
     where (b.blocker_id = v_first and b.blocked_id = v_second)
        or (b.blocker_id = v_second and b.blocked_id = v_first)
  ) then
    raise exception 'This social connection is not available';
  end if;
  return new;
end;
$$;
revoke all on function public.prevent_blocked_social_edge() from public, anon, authenticated;

drop trigger if exists social_friend_requests_block_guard on public.social_friend_requests;
create trigger social_friend_requests_block_guard
before insert on public.social_friend_requests
for each row execute function public.prevent_blocked_social_edge();

drop trigger if exists user_follows_block_guard on public.user_follows;
create trigger user_follows_block_guard
before insert on public.user_follows
for each row execute function public.prevent_blocked_social_edge();

create or replace function public.cleanup_social_edges_on_block()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.social_friend_requests fr
   where (fr.requester_id = new.blocker_id and fr.recipient_id = new.blocked_id)
      or (fr.requester_id = new.blocked_id and fr.recipient_id = new.blocker_id);

  delete from public.user_follows f
   where (f.follower_id = new.blocker_id and f.following_id = new.blocked_id)
      or (f.follower_id = new.blocked_id and f.following_id = new.blocker_id);

  return new;
end;
$$;
revoke all on function public.cleanup_social_edges_on_block() from public, anon, authenticated;
drop trigger if exists user_blocks_cleanup_social_edges on public.user_blocks;
create trigger user_blocks_cleanup_social_edges
after insert on public.user_blocks
for each row execute function public.cleanup_social_edges_on_block();

-- Minimal public directory results are returned only through authenticated,
-- fixed-search-path functions. Email, phone, and other profile fields are never returned.
create or replace function public.search_social_users(p_query text)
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

create or replace function public.list_social_people(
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

create or replace function public.list_social_requests(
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

create or replace function public.get_social_counts()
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

revoke all on function public.search_social_users(text) from public, anon;
revoke all on function public.list_social_people(text, integer, integer) from public, anon;
revoke all on function public.list_social_requests(text, integer, integer) from public, anon;
revoke all on function public.get_social_counts() from public, anon;
grant execute on function public.search_social_users(text) to authenticated;
grant execute on function public.list_social_people(text, integer, integer) to authenticated;
grant execute on function public.list_social_requests(text, integer, integer) to authenticated;
grant execute on function public.get_social_counts() to authenticated;

-- Publish relationship changes for signed-in clients that subscribe to them.
do $$
begin
  if exists (select 1 from pg_catalog.pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_catalog.pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'social_friend_requests') then
      alter publication supabase_realtime add table public.social_friend_requests;
    end if;
    if not exists (select 1 from pg_catalog.pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'user_follows') then
      alter publication supabase_realtime add table public.user_follows;
    end if;
    if not exists (select 1 from pg_catalog.pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'user_blocks') then
      alter publication supabase_realtime add table public.user_blocks;
    end if;
  end if;
end
$$;


-- After an unblock, the same pair cannot be blocked again for 16 hours.
-- Cooldown history is private and writable only by trigger functions.
create table if not exists public.user_block_cooldowns (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  unblocked_at timestamptz not null,
  primary key (blocker_id, blocked_id),
  constraint user_block_cooldowns_no_self check (blocker_id <> blocked_id)
);
alter table public.user_block_cooldowns enable row level security;
revoke all on public.user_block_cooldowns from anon, authenticated;

create or replace function public.record_user_unblock_cooldown()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_block_cooldowns (blocker_id, blocked_id, unblocked_at)
  values (old.blocker_id, old.blocked_id, pg_catalog.now())
  on conflict (blocker_id, blocked_id)
  do update set unblocked_at = excluded.unblocked_at;
  return old;
end;
$$;
revoke all on function public.record_user_unblock_cooldown() from public, anon, authenticated;

drop trigger if exists user_blocks_record_unblock_cooldown on public.user_blocks;
create trigger user_blocks_record_unblock_cooldown
after delete on public.user_blocks
for each row execute function public.record_user_unblock_cooldown();

create or replace function public.enforce_user_block_cooldown()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_unblocked_at timestamptz;
begin
  select c.unblocked_at
    into v_unblocked_at
    from public.user_block_cooldowns c
   where c.blocker_id = new.blocker_id
     and c.blocked_id = new.blocked_id
   for update;

  if found and v_unblocked_at > pg_catalog.now() - interval '16 hours' then
    raise exception using
      errcode = 'P0001',
      message = 'BLOCK_COOLDOWN_ACTIVE',
      detail = 'This user can be blocked again 16 hours after unblocking.';
  end if;

  return new;
end;
$$;
revoke all on function public.enforce_user_block_cooldown() from public, anon, authenticated;

drop trigger if exists user_blocks_enforce_cooldown on public.user_blocks;
create trigger user_blocks_enforce_cooldown
before insert on public.user_blocks
for each row execute function public.enforce_user_block_cooldown();

commit;
