-- NEXTGEN Social Platform completion: feed privacy, private media, blocked messaging,
-- profile details, and social activity notifications.
-- Apply only after review and explicit Owner approval.

begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to anon, authenticated;

alter table public.user_profiles
  add column if not exists interests_lifestyle text
    check (interests_lifestyle is null or char_length(interests_lifestyle) <= 1000),
  add column if not exists personal_background text
    check (personal_background is null or char_length(personal_background) <= 1000);
grant select (interests_lifestyle, personal_background) on public.user_profiles to authenticated;
grant insert (interests_lifestyle, personal_background) on public.user_profiles to authenticated;
grant update (interests_lifestyle, personal_background) on public.user_profiles to authenticated;

alter table public.home_feed_posts
  add column if not exists audience text not null default 'public'
    check (audience in ('public','friends','only_me'));
grant select (audience) on public.home_feed_posts to anon, authenticated;
grant insert (audience) on public.home_feed_posts to authenticated;
create index if not exists home_feed_posts_audience_created_idx
  on public.home_feed_posts(audience, created_at desc, id desc);
create index if not exists social_friend_requests_accepted_pair_idx
  on public.social_friend_requests(requester_id, recipient_id)
  where status = 'accepted';

create or replace function private.has_social_block(p_user_a uuid, p_user_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_user_a is not null and p_user_b is not null and exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = p_user_a and b.blocked_id = p_user_b)
       or (b.blocker_id = p_user_b and b.blocked_id = p_user_a)
  );
$$;

create or replace function private.can_view_home_feed_post(p_post_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.home_feed_posts p
    where p.id = p_post_id
      and (
        p.user_id = auth.uid()
        or (
          p.audience = 'public'
          and not private.has_social_block(auth.uid(), p.user_id)
        )
        or (
          p.audience = 'friends'
          and auth.uid() is not null
          and not private.has_social_block(auth.uid(), p.user_id)
          and exists (
            select 1 from public.social_friend_requests f
            where f.status = 'accepted'
              and ((f.requester_id = auth.uid() and f.recipient_id = p.user_id)
                or (f.requester_id = p.user_id and f.recipient_id = auth.uid()))
          )
        )
      )
  );
$$;

create or replace function private.can_view_home_feed_image(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.home_feed_posts p
    where p.image_path = p_path
      and private.can_view_home_feed_post(p.id)
  );
$$;

revoke all on function private.has_social_block(uuid,uuid) from public;
revoke all on function private.can_view_home_feed_post(uuid) from public;
revoke all on function private.can_view_home_feed_image(text) from public;
grant execute on function private.has_social_block(uuid,uuid) to anon, authenticated;
grant execute on function private.can_view_home_feed_post(uuid) to anon, authenticated;
grant execute on function private.can_view_home_feed_image(text) to anon, authenticated;

drop policy if exists home_feed_posts_public_read on public.home_feed_posts;
drop policy if exists home_feed_posts_audience_read on public.home_feed_posts;
create policy home_feed_posts_audience_read
on public.home_feed_posts for select to anon, authenticated
using (private.can_view_home_feed_post(id));

drop policy if exists home_feed_posts_owner_insert on public.home_feed_posts;
create policy home_feed_posts_owner_insert
on public.home_feed_posts for insert to authenticated
with check (
  user_id = (select auth.uid())
  and audience in ('public','friends','only_me')
  and (image_path is null or split_part(image_path, '/', 1) = (select auth.uid())::text)
  and char_length(body) <= 3000
  and (char_length(btrim(body)) > 0 or image_path is not null)
);

grant update (body, image_path, audience) on public.home_feed_posts to authenticated;
drop policy if exists home_feed_posts_owner_update on public.home_feed_posts;
create policy home_feed_posts_owner_update
on public.home_feed_posts for update to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and audience in ('public','friends','only_me')
  and (image_path is null or split_part(image_path, '/', 1) = (select auth.uid())::text)
);

drop policy if exists home_feed_likes_public_read on public.home_feed_likes;
drop policy if exists home_feed_likes_visible_post_read on public.home_feed_likes;
create policy home_feed_likes_visible_post_read
on public.home_feed_likes for select to anon, authenticated
using (private.can_view_home_feed_post(post_id));

drop policy if exists home_feed_likes_owner_insert on public.home_feed_likes;
create policy home_feed_likes_owner_insert
on public.home_feed_likes for insert to authenticated
with check (
  user_id = (select auth.uid())
  and private.can_view_home_feed_post(post_id)
  and exists (
    select 1 from public.home_feed_posts p
    where p.id = post_id
      and not private.has_social_block((select auth.uid()), p.user_id)
  )
);

drop policy if exists home_feed_comments_public_read on public.home_feed_comments;
drop policy if exists home_feed_comments_visible_post_read on public.home_feed_comments;
create policy home_feed_comments_visible_post_read
on public.home_feed_comments for select to anon, authenticated
using (private.can_view_home_feed_post(post_id));

drop policy if exists home_feed_comments_owner_insert on public.home_feed_comments;
create policy home_feed_comments_owner_insert
on public.home_feed_comments for insert to authenticated
with check (
  user_id = (select auth.uid())
  and char_length(btrim(body)) between 1 and 1000
  and private.can_view_home_feed_post(post_id)
  and exists (
    select 1 from public.home_feed_posts p
    where p.id = post_id
      and not private.has_social_block((select auth.uid()), p.user_id)
  )
);

-- Private bucket: signed URLs are issued only after the Storage SELECT policy
-- confirms that the parent post is visible to the requesting account.
update storage.buckets
set public = false
where id = 'home-feed';

drop policy if exists home_feed_images_public_read on storage.objects;
drop policy if exists home_feed_images_visible_post_read on storage.objects;
create policy home_feed_images_visible_post_read
on storage.objects for select to anon, authenticated
using (
  bucket_id = 'home-feed'
  and private.can_view_home_feed_image(name)
);

-- Restrict one-to-one conversations when either participant has blocked the other.
create or replace function private.can_access_direct_conversation(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and exists (
      select 1
      from public.direct_conversation_members mine
      join public.direct_conversation_members other_member
        on other_member.conversation_id = mine.conversation_id
       and other_member.user_id <> mine.user_id
      where mine.conversation_id = p_conversation_id
        and mine.user_id = auth.uid()
        and not private.has_social_block(mine.user_id, other_member.user_id)
    );
$$;
revoke all on function private.can_access_direct_conversation(uuid) from public;
grant execute on function private.can_access_direct_conversation(uuid) to authenticated;

drop policy if exists direct_conversations_member_read on public.direct_conversations;
create policy direct_conversations_member_read
on public.direct_conversations for select to authenticated
using (private.can_access_direct_conversation(id));

drop policy if exists direct_messages_member_read on public.direct_messages;
create policy direct_messages_member_read
on public.direct_messages for select to authenticated
using (private.can_access_direct_conversation(conversation_id));

drop policy if exists direct_messages_member_insert on public.direct_messages;
create policy direct_messages_member_insert
on public.direct_messages for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and char_length(btrim(body)) between 1 and 4000
  and private.can_access_direct_conversation(conversation_id)
);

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
revoke all on function public.create_direct_conversation(uuid) from public, anon;
grant execute on function public.create_direct_conversation(uuid) to authenticated;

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
set search_path = ''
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
     and not private.has_social_block(auth.uid(), other_member.user_id)
   order by coalesce(latest.created_at, c.created_at) desc;
$$;
revoke all on function public.list_direct_conversations() from public, anon;
grant execute on function public.list_direct_conversations() to authenticated;

-- Social activity notification category and event producers.
alter table public.user_notifications
  drop constraint if exists user_notifications_category_check;
alter table public.user_notifications
  add constraint user_notifications_category_check
  check (category in ('security','account','product','system','social'));

create or replace function private.emit_social_notification(
  p_user_id uuid, p_title text, p_body text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user_id is null or p_user_id = auth.uid() then return; end if;
  if coalesce((
    select pref.in_app_notifications
    from public.user_notification_preferences pref
    where pref.user_id = p_user_id
  ), true) then
    insert into public.user_notifications(user_id, category, title, body)
    values (p_user_id, 'social', left(p_title,140), left(p_body,1000));
  end if;
end;
$$;
revoke all on function private.emit_social_notification(uuid,text,text) from public, anon, authenticated;

create or replace function private.notify_social_friend_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  select coalesce(nullif(display_name,''), nullif(username,''), 'A NEXTGEN user')
    into v_name from public.user_profiles where id = new.requester_id;
  if tg_op = 'INSERT' and new.status = 'pending' then
    perform private.emit_social_notification(new.recipient_id, 'New friend request', v_name || ' sent you a friend request.');
  elsif tg_op = 'UPDATE' and old.status = 'pending' and new.status = 'accepted' then
    select coalesce(nullif(display_name,''), nullif(username,''), 'A NEXTGEN user')
      into v_name from public.user_profiles where id = new.recipient_id;
    perform private.emit_social_notification(new.requester_id, 'Friend request accepted', v_name || ' accepted your friend request.');
  end if;
  return new;
end;
$$;
revoke all on function private.notify_social_friend_request() from public, anon, authenticated;
drop trigger if exists social_friend_request_notification on public.social_friend_requests;
create trigger social_friend_request_notification
after insert or update of status on public.social_friend_requests
for each row execute function private.notify_social_friend_request();

create or replace function private.notify_social_follow()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare v_name text;
begin
  select coalesce(nullif(display_name,''), nullif(username,''), 'A NEXTGEN user')
    into v_name from public.user_profiles where id = new.follower_id;
  perform private.emit_social_notification(new.following_id, 'New follower', v_name || ' started following you.');
  return new;
end;
$$;
revoke all on function private.notify_social_follow() from public, anon, authenticated;
drop trigger if exists social_follow_notification on public.user_follows;
create trigger social_follow_notification
after insert on public.user_follows
for each row execute function private.notify_social_follow();

create or replace function private.notify_home_feed_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
  v_name text;
begin
  if tg_table_name = 'home_feed_likes' then
    select user_id into v_owner from public.home_feed_posts where id = new.post_id;
  else
    select user_id into v_owner from public.home_feed_posts where id = new.post_id;
  end if;
  select coalesce(nullif(display_name,''), nullif(username,''), 'A NEXTGEN user')
    into v_name from public.user_profiles where id = new.user_id;
  if tg_table_name = 'home_feed_likes' then
    perform private.emit_social_notification(v_owner, 'New reaction', v_name || ' liked your post.');
  else
    perform private.emit_social_notification(v_owner, 'New comment', v_name || ' commented on your post.');
  end if;
  return new;
end;
$$;
revoke all on function private.notify_home_feed_activity() from public, anon, authenticated;
drop trigger if exists home_feed_like_notification on public.home_feed_likes;
create trigger home_feed_like_notification after insert on public.home_feed_likes
for each row execute function private.notify_home_feed_activity();
drop trigger if exists home_feed_comment_notification on public.home_feed_comments;
create trigger home_feed_comment_notification after insert on public.home_feed_comments
for each row execute function private.notify_home_feed_activity();

commit;
