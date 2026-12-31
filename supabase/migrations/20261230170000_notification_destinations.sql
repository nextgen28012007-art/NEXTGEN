-- NEXTGEN notification destinations and target availability.
-- Review/apply only with explicit Owner approval.
begin;

-- Keep global People search consistent with the profile visibility controls.
create or replace function public.search_social_users_page(
  p_query text,
  p_limit integer default 20,
  p_offset integer default 0
)
returns table(user_id uuid,display_name text,username text,avatar_path text,
  friendship_status text,is_following boolean,is_followed_by boolean)
language sql stable security definer set search_path=''
as $$
 select p.id,
  coalesce(nullif(p.display_name,''),nullif(p.username,''),'NEXTGEN Member'),
  p.username,p.avatar_path,
  case
   when exists(select 1 from public.social_friend_requests fr where fr.status='accepted'
    and ((fr.requester_id=auth.uid() and fr.recipient_id=p.id) or (fr.requester_id=p.id and fr.recipient_id=auth.uid()))) then 'friends'
   when exists(select 1 from public.social_friend_requests fr where fr.status='pending' and fr.requester_id=auth.uid() and fr.recipient_id=p.id) then 'request_sent'
   when exists(select 1 from public.social_friend_requests fr where fr.status='pending' and fr.requester_id=p.id and fr.recipient_id=auth.uid()) then 'request_received'
   else 'none' end,
  exists(select 1 from public.user_follows f where f.follower_id=auth.uid() and f.following_id=p.id),
  exists(select 1 from public.user_follows f where f.follower_id=p.id and f.following_id=auth.uid())
 from public.user_profiles p
 where auth.uid() is not null and p.id<>auth.uid()
  and length(pg_catalog.ltrim(pg_catalog.btrim(coalesce(p_query,'')),'@')) between 2 and 40
  and (pg_catalog.strpos(pg_catalog.lower(coalesce(p.display_name,'')),pg_catalog.lower(pg_catalog.ltrim(pg_catalog.btrim(p_query),'@')))>0
    or pg_catalog.strpos(pg_catalog.lower(coalesce(p.username,'')),pg_catalog.lower(pg_catalog.ltrim(pg_catalog.btrim(p_query),'@')))>0)
  and not private.has_social_block(auth.uid(),p.id)
  and private.can_view_profile_field(p.id,'profile')
 order by pg_catalog.lower(coalesce(p.display_name,p.username,'')),p.id
 limit least(greatest(coalesce(p_limit,20),1),50)
 offset greatest(coalesce(p_offset,0),0);
$$;
revoke all on function public.search_social_users_page(text,integer,integer) from public,anon;
grant execute on function public.search_social_users_page(text,integer,integer) to authenticated;

-- Keep notification list/header subscriptions live when Realtime is enabled.
do $$
begin
 if exists(select 1 from pg_catalog.pg_publication where pubname='supabase_realtime')
 and not exists(select 1 from pg_catalog.pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='user_notifications') then
  alter publication supabase_realtime add table public.user_notifications;
 end if;
end $$;

alter table public.user_notifications
  add column if not exists target_type text,
  add column if not exists target_id uuid;
alter table public.user_notifications
  drop constraint if exists user_notifications_target_type_check;
alter table public.user_notifications
  add constraint user_notifications_target_type_check
  check (target_type is null or target_type in ('friend_request','profile','post','conversation'));
create index if not exists user_notifications_target_lookup_idx
  on public.user_notifications(user_id, target_type, target_id)
  where target_id is not null;

create or replace function private.notify_social_friend_request()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_name text;
begin
  select coalesce(nullif(display_name,''),nullif(username,''),'A NEXTGEN user')
    into v_name from public.user_profiles where id = new.requester_id;
  if tg_op = 'INSERT' and new.status = 'pending' then
    insert into public.user_notifications(user_id,category,title,body,target_type,target_id)
    select new.recipient_id,'social','New friend request',left(v_name || ' sent you a friend request.',1000),'friend_request',new.id
    where coalesce((select in_app_notifications from public.user_notification_preferences where user_id=new.recipient_id),true);
  elsif tg_op = 'UPDATE' and old.status = 'pending' and new.status = 'accepted' then
    select coalesce(nullif(display_name,''),nullif(username,''),'A NEXTGEN user')
      into v_name from public.user_profiles where id = new.recipient_id;
    insert into public.user_notifications(user_id,category,title,body,target_type,target_id)
    select new.requester_id,'social','Friend request accepted',left(v_name || ' accepted your friend request.',1000),'friend_request',new.id
    where coalesce((select in_app_notifications from public.user_notification_preferences where user_id=new.requester_id),true);
  end if;
  return new;
end $$;

create or replace function private.notify_social_follow()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_name text;
begin
  select coalesce(nullif(display_name,''),nullif(username,''),'A NEXTGEN user')
    into v_name from public.user_profiles where id = new.follower_id;
  insert into public.user_notifications(user_id,category,title,body,target_type,target_id)
  select new.following_id,'social','New follower',left(v_name || ' started following you.',1000),'profile',new.follower_id
  where coalesce((select in_app_notifications from public.user_notification_preferences where user_id=new.following_id),true);
  return new;
end $$;

create or replace function private.notify_home_feed_activity()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_owner uuid; v_name text; v_title text; v_body text;
begin
  select user_id into v_owner from public.home_feed_posts where id=new.post_id;
  select coalesce(nullif(display_name,''),nullif(username,''),'A NEXTGEN user')
    into v_name from public.user_profiles where id=new.user_id;
  if tg_table_name='home_feed_likes' then
    v_title:='New reaction'; v_body:=v_name || ' liked your post.';
  else
    v_title:='New comment'; v_body:=v_name || ' commented on your post.';
  end if;
  if v_owner is not null and v_owner <> new.user_id then
    insert into public.user_notifications(user_id,category,title,body,target_type,target_id)
    select v_owner,'social',v_title,left(v_body,1000),'post',new.post_id
    where coalesce((select in_app_notifications from public.user_notification_preferences where user_id=v_owner),true);
  end if;
  return new;
end $$;

create or replace function private.notify_direct_message()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_recipient uuid; v_name text;
begin
  select user_id into v_recipient from public.direct_conversation_members
   where conversation_id=new.conversation_id and user_id<>new.sender_id limit 1;
  if v_recipient is not null and not private.has_social_block(new.sender_id,v_recipient) then
    select coalesce(nullif(display_name,''),nullif(username,''),'A NEXTGEN user')
      into v_name from public.user_profiles where id=new.sender_id;
    insert into public.user_notifications(user_id,category,title,body,target_type,target_id)
    select v_recipient,'social','New message',left(v_name || ' sent you a message.',1000),'conversation',new.conversation_id
    where coalesce((select in_app_notifications from public.user_notification_preferences where user_id=v_recipient),true);
  end if;
  return new;
end $$;
commit;
