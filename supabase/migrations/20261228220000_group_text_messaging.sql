-- NEXTGEN Group Text Messaging
-- Adds database-enforced group membership, message history boundaries, and management RPCs.
-- Apply only after review and explicit Owner approval; this file is staged on a feature branch.

begin;

alter table public.direct_conversations
  add column if not exists conversation_type text not null default 'direct',
  add column if not exists group_name text,
  add column if not exists created_by uuid references auth.users(id) on delete set null;

alter table public.direct_conversations
  drop constraint if exists direct_conversations_type_check;
alter table public.direct_conversations
  add constraint direct_conversations_type_check
  check (
    (conversation_type = 'direct' and group_name is null)
    or (conversation_type = 'group' and group_name is not null
        and char_length(btrim(group_name)) between 1 and 60)
  );

alter table public.direct_conversation_members
  add column if not exists member_role text not null default 'member',
  add column if not exists left_at timestamptz;

alter table public.direct_conversation_members
  drop constraint if exists direct_conversation_members_role_check;
alter table public.direct_conversation_members
  add constraint direct_conversation_members_role_check
  check (member_role in ('owner','admin','member'));

create index if not exists direct_conversation_members_active_idx
  on public.direct_conversation_members(conversation_id,user_id)
  where left_at is null;
create index if not exists direct_messages_conversation_created_idx
  on public.direct_messages(conversation_id,created_at,id);

-- Membership checks run in the private schema so the exposed Data API cannot
-- call the privileged implementation directly.
create or replace function private.can_access_direct_conversation(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1
      from public.direct_conversation_members mine
      join public.direct_conversations c on c.id = mine.conversation_id
     where mine.conversation_id = p_conversation_id
       and mine.user_id = auth.uid()
       and mine.left_at is null
       and (
         c.conversation_type = 'group'
         or (
           c.conversation_type = 'direct'
           and (select count(*) from public.direct_conversation_members m
                 where m.conversation_id = c.id) = 2
           and not exists (
             select 1
               from public.direct_conversation_members other_member
              where other_member.conversation_id = c.id
                and other_member.user_id <> auth.uid()
                and private.has_social_block(auth.uid(), other_member.user_id)
           )
         )
       )
  );
$$;

create or replace function private.can_read_direct_message(
  p_conversation_id uuid,
  p_created_at timestamptz
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1
      from public.direct_conversation_members m
      join public.direct_conversations c on c.id = m.conversation_id
     where m.conversation_id = p_conversation_id
       and m.user_id = auth.uid()
       and p_created_at >= m.joined_at
       and (m.left_at is null or p_created_at <= m.left_at)
       and (
         c.conversation_type = 'group'
         or (
           c.conversation_type = 'direct'
           and m.left_at is null
           and (select count(*) from public.direct_conversation_members x
                 where x.conversation_id = c.id) = 2
           and not exists (
             select 1
               from public.direct_conversation_members other_member
              where other_member.conversation_id = c.id
                and other_member.user_id <> auth.uid()
                and private.has_social_block(auth.uid(), other_member.user_id)
           )
         )
       )
  );
$$;

create or replace function private.enforce_direct_message_identity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception using errcode='42501', message='Authentication required';
  end if;
  new.sender_id := auth.uid();
  new.created_at := clock_timestamp();
  return new;
end;
$$;
revoke all on function private.enforce_direct_message_identity() from public,anon,authenticated;
drop trigger if exists direct_messages_enforce_identity on public.direct_messages;
create trigger direct_messages_enforce_identity
before insert on public.direct_messages
for each row execute function private.enforce_direct_message_identity();

revoke all on function private.can_access_direct_conversation(uuid) from public, anon;
revoke all on function private.can_read_direct_message(uuid,timestamptz) from public, anon;
grant execute on function private.can_access_direct_conversation(uuid) to authenticated;
grant execute on function private.can_read_direct_message(uuid,timestamptz) to authenticated;

drop policy if exists direct_conversations_member_read on public.direct_conversations;
create policy direct_conversations_member_read
on public.direct_conversations for select to authenticated
using (private.can_access_direct_conversation(id));

drop policy if exists direct_messages_member_read on public.direct_messages;
create policy direct_messages_member_read
on public.direct_messages for select to authenticated
using (private.can_read_direct_message(conversation_id,created_at));

drop policy if exists direct_messages_member_insert on public.direct_messages;
create policy direct_messages_member_insert
on public.direct_messages for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and char_length(btrim(body)) between 1 and 4000
  and created_at <= clock_timestamp()
  and exists (
    select 1 from public.direct_conversation_members m
     where m.conversation_id=direct_messages.conversation_id
       and m.user_id=(select auth.uid())
       and m.left_at is null
       and created_at >= m.joined_at
  )
  and private.can_access_direct_conversation(conversation_id)
);

-- Membership rows are never writable by browser clients. All membership
-- changes go through narrowly scoped private RPC implementations.
revoke insert, update, delete on public.direct_conversation_members from anon, authenticated;
grant select on public.direct_conversation_members to authenticated;
drop policy if exists direct_members_self_read on public.direct_conversation_members;
drop policy if exists direct_members_group_read on public.direct_conversation_members;
create policy direct_members_group_read
on public.direct_conversation_members for select to authenticated
using (
  user_id = (select auth.uid())
  or (
    left_at is null
    and exists (
      select 1 from public.direct_conversations c
       where c.id = direct_conversation_members.conversation_id
         and c.conversation_type = 'group'
         and private.can_access_direct_conversation(c.id)
    )
  )
);

create or replace function private.create_group_conversation_impl(
  p_group_name text,
  p_member_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_id uuid;
  v_distinct_count integer;
begin
  if v_me is null then raise exception 'Authentication required'; end if;
  if char_length(btrim(coalesce(p_group_name,''))) not between 1 and 60 then
    raise exception 'Group name must be 1 to 60 characters';
  end if;
  if p_member_ids is null or cardinality(p_member_ids) not between 2 and 49 then
    raise exception 'Choose 2 to 49 other members';
  end if;
  select count(distinct x)::integer into v_distinct_count
    from unnest(p_member_ids) x
   where x is not null and x <> v_me;
  if v_distinct_count <> cardinality(p_member_ids) then
    raise exception 'Group members must be unique and cannot include yourself';
  end if;
  if exists (
    select 1 from unnest(p_member_ids) x
     where not exists (select 1 from public.user_profiles p where p.id = x)
  ) then
    raise exception 'One or more NEXTGEN users were not found';
  end if;

  insert into public.direct_conversations(conversation_type,group_name,created_by)
  values ('group',btrim(p_group_name),v_me)
  returning id into v_id;

  insert into public.direct_conversation_members(conversation_id,user_id,member_role)
  values (v_id,v_me,'owner');

  insert into public.direct_conversation_members(conversation_id,user_id,member_role)
  select v_id,x,'member' from unnest(p_member_ids) x;

  return v_id;
end;
$$;

create or replace function private.add_group_member_impl(
  p_conversation_id uuid,
  p_user_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare v_role text; v_type text; v_active_count integer;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select c.conversation_type into v_type
    from public.direct_conversations c where c.id = p_conversation_id for update;
  if v_type is distinct from 'group' then raise exception 'Group conversation not found'; end if;
  select m.member_role into v_role
    from public.direct_conversation_members m
   where m.conversation_id = p_conversation_id
     and m.user_id = auth.uid() and m.left_at is null;
  if coalesce(v_role,'') not in ('owner','admin') then
    raise exception using errcode='42501', message='Only group admins can add members';
  end if;
  if p_user_id is null or not exists (
    select 1 from public.user_profiles p where p.id = p_user_id
  ) then raise exception 'NEXTGEN user not found'; end if;
  select count(*)::integer into v_active_count
    from public.direct_conversation_members m
   where m.conversation_id=p_conversation_id and m.left_at is null;
  if v_active_count >= 50 then raise exception 'Group is full'; end if;

  insert into public.direct_conversation_members(conversation_id,user_id,member_role,joined_at,left_at)
  values (p_conversation_id,p_user_id,'member',now(),null)
  on conflict (conversation_id,user_id) do update
    set member_role='member', joined_at=clock_timestamp(), left_at=null
    where public.direct_conversation_members.left_at is not null;
  return true;
end;
$$;

create or replace function private.remove_group_member_impl(
  p_conversation_id uuid,
  p_user_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare v_role text; v_target_role text; v_type text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select c.conversation_type into v_type from public.direct_conversations c where c.id=p_conversation_id for update;
  if v_type is distinct from 'group' then raise exception 'Group conversation not found'; end if;
  select m.member_role into v_role
    from public.direct_conversation_members m
   where m.conversation_id=p_conversation_id and m.user_id=auth.uid() and m.left_at is null;
  select m.member_role into v_target_role
    from public.direct_conversation_members m
   where m.conversation_id=p_conversation_id and m.user_id=p_user_id and m.left_at is null;
  if coalesce(v_role,'') not in ('owner','admin') then
    raise exception using errcode='42501', message='Only group admins can remove members';
  end if;
  if v_target_role is null then raise exception 'Active group member not found'; end if;
  if v_role='admin' and v_target_role='admin' then
    raise exception using errcode='42501', message='Admins cannot remove another admin';
  end if;
  if v_target_role='owner' or p_user_id=auth.uid() then
    raise exception 'Owner cannot be removed; use Leave Group to transfer ownership';
  end if;
  update public.direct_conversation_members
     set left_at=clock_timestamp()
   where conversation_id=p_conversation_id and user_id=p_user_id and left_at is null;
  return true;
end;
$$;

create or replace function private.leave_group_conversation_impl(p_conversation_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare v_role text; v_successor uuid; v_type text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select c.conversation_type into v_type from public.direct_conversations c where c.id=p_conversation_id for update;
  if v_type is distinct from 'group' then raise exception 'Group conversation not found'; end if;
  select m.member_role into v_role
    from public.direct_conversation_members m
   where m.conversation_id=p_conversation_id and m.user_id=auth.uid() and m.left_at is null;
  if v_role is null then raise exception 'Active group membership not found'; end if;
  if v_role='owner' then
    select m.user_id into v_successor
      from public.direct_conversation_members m
     where m.conversation_id=p_conversation_id and m.user_id<>auth.uid() and m.left_at is null
     order by case m.member_role when 'admin' then 0 else 1 end, m.joined_at, m.user_id
     limit 1;
    if v_successor is null then
      raise exception 'Add another active member before the group owner leaves';
    end if;
    update public.direct_conversation_members set member_role='owner'
     where conversation_id=p_conversation_id and user_id=v_successor and left_at is null;
  end if;
  update public.direct_conversation_members
     set left_at=now()
   where conversation_id=p_conversation_id and user_id=auth.uid() and left_at is null;
  return true;
end;
$$;

create or replace function private.rename_group_conversation_impl(
  p_conversation_id uuid,
  p_group_name text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare v_role text; v_type text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select c.conversation_type into v_type from public.direct_conversations c where c.id=p_conversation_id for update;
  if v_type is distinct from 'group' then raise exception 'Group conversation not found'; end if;
  if char_length(btrim(coalesce(p_group_name,''))) not between 1 and 60 then
    raise exception 'Group name must be 1 to 60 characters';
  end if;
  select m.member_role into v_role
    from public.direct_conversation_members m
   where m.conversation_id=p_conversation_id and m.user_id=auth.uid() and m.left_at is null;
  if coalesce(v_role,'') not in ('owner','admin') then
    raise exception using errcode='42501', message='Only group admins can rename the group';
  end if;
  update public.direct_conversations
     set group_name=btrim(p_group_name),updated_at=now()
   where id=p_conversation_id and conversation_type='group';
  return found;
end;
$$;

drop function if exists public.list_direct_conversations();
drop function if exists private.list_direct_conversations_impl();

create function private.list_direct_conversations_impl()
returns table(
  conversation_id uuid,
  other_user_id uuid,
  display_name text,
  username text,
  last_message text,
  last_message_at timestamptz,
  unread_count bigint,
  conversation_type text
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id,
         case when c.conversation_type='direct' then other_member.user_id else null end,
         case when c.conversation_type='group' then c.group_name
              else coalesce(nullif(p.display_name,''),nullif(p.username,''),'NEXTGEN user') end,
         case when c.conversation_type='group' then null else p.username end,
         latest.body,
         coalesce(latest.created_at,c.created_at),
         (select count(*)::bigint from public.direct_messages unread
           where unread.conversation_id=c.id and unread.sender_id<>auth.uid()
             and unread.created_at>coalesce(read_state.last_read_at,'-infinity'::timestamptz)
             and unread.created_at>=mine.joined_at),
         c.conversation_type
    from public.direct_conversations c
    join public.direct_conversation_members mine
      on mine.conversation_id=c.id and mine.user_id=auth.uid() and mine.left_at is null
    left join lateral (
      select m.user_id from public.direct_conversation_members m
       where m.conversation_id=c.id and m.user_id<>auth.uid() and m.left_at is null
       order by m.joined_at limit 1
    ) other_member on c.conversation_type='direct'
    left join public.user_profiles p on p.id=other_member.user_id
    left join public.direct_conversation_reads read_state
      on read_state.conversation_id=c.id and read_state.user_id=auth.uid()
    left join lateral (
      select dm.body,dm.created_at from public.direct_messages dm
       where dm.conversation_id=c.id and dm.created_at>=mine.joined_at
       order by dm.created_at desc,dm.id desc limit 1
    ) latest on true
   where auth.uid() is not null
     and private.can_access_direct_conversation(c.id)
   order by coalesce(latest.created_at,c.created_at) desc;
$$;

-- Group membership changes are exposed only through invoker wrappers to
-- private SECURITY DEFINER implementations with explicit auth.uid() checks.
create or replace function public.create_group_conversation(p_group_name text,p_member_ids uuid[])
returns uuid language sql security invoker set search_path=''
as $$ select private.create_group_conversation_impl(p_group_name,p_member_ids); $$;
create or replace function public.add_group_member(p_conversation_id uuid,p_user_id uuid)
returns boolean language sql security invoker set search_path=''
as $$ select private.add_group_member_impl(p_conversation_id,p_user_id); $$;
create or replace function public.remove_group_member(p_conversation_id uuid,p_user_id uuid)
returns boolean language sql security invoker set search_path=''
as $$ select private.remove_group_member_impl(p_conversation_id,p_user_id); $$;
create or replace function public.leave_group_conversation(p_conversation_id uuid)
returns boolean language sql security invoker set search_path=''
as $$ select private.leave_group_conversation_impl(p_conversation_id); $$;
create or replace function public.rename_group_conversation(p_conversation_id uuid,p_group_name text)
returns boolean language sql security invoker set search_path=''
as $$ select private.rename_group_conversation_impl(p_conversation_id,p_group_name); $$;

-- Return group member summaries only to current group members.
create or replace function private.list_group_members_impl(p_conversation_id uuid)
returns table(user_id uuid,display_name text,username text,member_role text,joined_at timestamptz)
language sql stable security definer set search_path=''
as $$
  select m.user_id,
         coalesce(nullif(p.display_name,''),nullif(p.username,''),'NEXTGEN user'),
         p.username,m.member_role,m.joined_at
    from public.direct_conversation_members m
    join public.user_profiles p on p.id=m.user_id
   where m.conversation_id=p_conversation_id and m.left_at is null
     and private.can_access_direct_conversation(p_conversation_id)
   order by m.joined_at,m.user_id;
$$;
create or replace function public.list_group_members(p_conversation_id uuid)
returns table(user_id uuid,display_name text,username text,member_role text,joined_at timestamptz)
language sql stable security invoker set search_path=''
as $$ select * from private.list_group_members_impl(p_conversation_id); $$;

-- Notify every other active group member, not just the first member.
create or replace function private.notify_direct_message()
returns trigger
language plpgsql
security definer
set search_path=''
as $$
declare v_recipient uuid; v_name text;
begin
  select coalesce(nullif(display_name,''),nullif(username,''),'A NEXTGEN user')
    into v_name from public.user_profiles where id=new.sender_id;
  for v_recipient in
    select m.user_id from public.direct_conversation_members m
     where m.conversation_id=new.conversation_id and m.user_id<>new.sender_id
       and m.left_at is null
  loop
    if (select c.conversation_type from public.direct_conversations c where c.id=new.conversation_id)='group'
       or not private.has_social_block(new.sender_id,v_recipient) then
      perform private.emit_social_notification(
        v_recipient,'New message',v_name || ' sent a message.'
      );
    end if;
  end loop;
  return new;
end;
$$;

revoke all on function private.create_group_conversation_impl(text,uuid[]) from public,anon;
revoke all on function private.add_group_member_impl(uuid,uuid) from public,anon;
revoke all on function private.remove_group_member_impl(uuid,uuid) from public,anon;
revoke all on function private.leave_group_conversation_impl(uuid) from public,anon;
revoke all on function private.rename_group_conversation_impl(uuid,text) from public,anon;
revoke all on function private.list_direct_conversations_impl() from public,anon;
revoke all on function private.list_group_members_impl(uuid) from public,anon;
grant execute on function private.create_group_conversation_impl(text,uuid[]) to authenticated;
grant execute on function private.add_group_member_impl(uuid,uuid) to authenticated;
grant execute on function private.remove_group_member_impl(uuid,uuid) to authenticated;
grant execute on function private.leave_group_conversation_impl(uuid) to authenticated;
grant execute on function private.rename_group_conversation_impl(uuid,text) to authenticated;
grant execute on function private.list_direct_conversations_impl() to authenticated;
grant execute on function private.list_group_members_impl(uuid) to authenticated;

revoke all on function public.create_group_conversation(text,uuid[]) from public,anon;
revoke all on function public.add_group_member(uuid,uuid) from public,anon;
revoke all on function public.remove_group_member(uuid,uuid) from public,anon;
revoke all on function public.leave_group_conversation(uuid) from public,anon;
revoke all on function public.rename_group_conversation(uuid,text) from public,anon;
revoke all on function public.list_group_members(uuid) from public,anon;
grant execute on function public.create_group_conversation(text,uuid[]) to authenticated;
grant execute on function public.add_group_member(uuid,uuid) to authenticated;
grant execute on function public.remove_group_member(uuid,uuid) to authenticated;
grant execute on function public.leave_group_conversation(uuid) to authenticated;
grant execute on function public.rename_group_conversation(uuid,text) to authenticated;
grant execute on function public.list_group_members(uuid) to authenticated;

-- Preserve the existing public list RPC signature by updating it to the
-- extended private result and exposing group metadata to the client.
drop function if exists public.list_direct_conversations();
create function public.list_direct_conversations()
returns table(
  conversation_id uuid,other_user_id uuid,display_name text,username text,
  last_message text,last_message_at timestamptz,unread_count bigint,conversation_type text
)
language sql stable security invoker set search_path=''
as $$ select * from private.list_direct_conversations_impl(); $$;
revoke all on function public.list_direct_conversations() from public,anon;
grant execute on function public.list_direct_conversations() to authenticated;

commit;
