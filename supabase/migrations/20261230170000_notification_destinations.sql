-- NEXTGEN notification destinations and target availability.
-- Review/apply only with explicit Owner approval.
begin;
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
