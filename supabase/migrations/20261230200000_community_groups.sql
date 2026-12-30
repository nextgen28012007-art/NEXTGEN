-- NEXTGEN Community Groups: tenant-scoped groups, membership requests and group posts.
-- Development-branch migration only. Review before applying to any Supabase environment.
begin;

create schema if not exists private;
grant usage on schema private to authenticated;

create table if not exists public.community_groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 3 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,50}$'),
  description text not null default '' check (char_length(description) <= 1000),
  visibility text not null default 'public' check (visibility in ('public','private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists community_groups_created_idx on public.community_groups(created_at desc);

create table if not exists public.community_group_members (
  group_id uuid not null references public.community_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','moderator','member')),
  status text not null default 'pending' check (status in ('active','pending')),
  joined_at timestamptz not null default now(),
  primary key(group_id,user_id)
);
create index if not exists community_group_members_user_idx on public.community_group_members(user_id,status,group_id);

create table if not exists public.community_group_posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.community_groups(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists community_group_posts_group_created_idx on public.community_group_posts(group_id,created_at desc);

create or replace function private.is_community_group_member(p_group_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$
 select auth.uid() is not null and exists(
  select 1 from public.community_group_members m
  where m.group_id=p_group_id and m.user_id=auth.uid()
    and m.status='active'
 );
$$;
create or replace function private.is_community_group_owner(p_group_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$
 select auth.uid() is not null and exists(
  select 1 from public.community_groups g where g.id=p_group_id and g.owner_id=auth.uid()
 );
$$;
revoke all on function private.is_community_group_member(uuid) from public,anon;
revoke all on function private.is_community_group_owner(uuid) from public,anon;
grant execute on function private.is_community_group_member(uuid) to authenticated;
grant execute on function private.is_community_group_owner(uuid) to authenticated;

create or replace function public.add_community_group_owner_membership()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 insert into public.community_group_members(group_id,user_id,role,status)
 values(new.id,new.owner_id,'owner','active')
 on conflict(group_id,user_id) do nothing;
 return new;
end;
$$;
revoke all on function public.add_community_group_owner_membership() from public,anon,authenticated;
drop trigger if exists community_group_owner_membership on public.community_groups;
create trigger community_group_owner_membership after insert on public.community_groups
for each row execute function public.add_community_group_owner_membership();

alter table public.community_groups enable row level security;
alter table public.community_group_members enable row level security;
alter table public.community_group_posts enable row level security;
create policy user_mfa_aal2_guard on public.community_groups
  as restrictive for all to authenticated
  using ((select private.user_mfa_access_allowed()))
  with check ((select private.user_mfa_access_allowed()));
create policy user_mfa_aal2_guard on public.community_group_members
  as restrictive for all to authenticated
  using ((select private.user_mfa_access_allowed()))
  with check ((select private.user_mfa_access_allowed()));
create policy user_mfa_aal2_guard on public.community_group_posts
  as restrictive for all to authenticated
  using ((select private.user_mfa_access_allowed()))
  with check ((select private.user_mfa_access_allowed()));
revoke all on public.community_groups,public.community_group_members,public.community_group_posts from anon,authenticated;
grant select,insert,delete on public.community_groups to authenticated;
grant update(name,slug,description,visibility,updated_at) on public.community_groups to authenticated;
grant select,insert,delete on public.community_group_members to authenticated;
grant update(role,status) on public.community_group_members to authenticated;
grant select,insert,delete on public.community_group_posts to authenticated;
grant update(body,updated_at) on public.community_group_posts to authenticated;

drop policy if exists community_groups_read on public.community_groups;
create policy community_groups_read on public.community_groups for select to authenticated
using(true);
drop policy if exists community_groups_create on public.community_groups;
create policy community_groups_create on public.community_groups for insert to authenticated
with check(owner_id=auth.uid());
drop policy if exists community_groups_owner_update on public.community_groups;
create policy community_groups_owner_update on public.community_groups for update to authenticated
using(owner_id=auth.uid()) with check(owner_id=auth.uid());
drop policy if exists community_groups_owner_delete on public.community_groups;
create policy community_groups_owner_delete on public.community_groups for delete to authenticated
using(owner_id=auth.uid());

drop policy if exists community_group_members_read on public.community_group_members;
create policy community_group_members_read on public.community_group_members for select to authenticated
using(user_id=auth.uid() or private.is_community_group_owner(group_id) or private.is_community_group_member(group_id));
drop policy if exists community_group_members_join on public.community_group_members;
create policy community_group_members_join on public.community_group_members for insert to authenticated
with check(
 user_id=auth.uid() and role='member'
 and exists(select 1 from public.community_groups g where g.id=group_id and g.owner_id<>auth.uid()
   and status=case when g.visibility='public' then 'active' else 'pending' end)
);
drop policy if exists community_group_members_owner_update on public.community_group_members;
create policy community_group_members_owner_update on public.community_group_members for update to authenticated
using(private.is_community_group_owner(group_id) and role<>'owner')
with check(private.is_community_group_owner(group_id) and role in ('member','moderator') and status in ('active','pending'));
drop policy if exists community_group_members_leave on public.community_group_members;
create policy community_group_members_leave on public.community_group_members for delete to authenticated
using((user_id=auth.uid() and role<>'owner') or private.is_community_group_owner(group_id) and role<>'owner');

drop policy if exists community_group_posts_member_read on public.community_group_posts;
create policy community_group_posts_member_read on public.community_group_posts for select to authenticated
using(private.is_community_group_member(group_id));
drop policy if exists community_group_posts_member_insert on public.community_group_posts;
create policy community_group_posts_member_insert on public.community_group_posts for insert to authenticated
with check(user_id=auth.uid() and private.is_community_group_member(group_id));
drop policy if exists community_group_posts_owner_update on public.community_group_posts;
create policy community_group_posts_owner_update on public.community_group_posts for update to authenticated
using(user_id=auth.uid() and private.is_community_group_member(group_id))
with check(user_id=auth.uid() and private.is_community_group_member(group_id));
drop policy if exists community_group_posts_owner_delete on public.community_group_posts;
create policy community_group_posts_owner_delete on public.community_group_posts for delete to authenticated
using(user_id=auth.uid() and private.is_community_group_member(group_id));

commit;
