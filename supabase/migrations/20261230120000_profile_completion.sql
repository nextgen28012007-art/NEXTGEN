-- NEXTGEN profile completion: private profile media and field-level visibility.
-- Review and apply through the approved Supabase migration workflow; never auto-run from the app.
begin;

alter table public.user_profiles
  add column if not exists cover_path text;

create table if not exists public.user_profile_privacy (
  user_id uuid primary key references auth.users(id) on delete cascade,
  profile_visibility text not null default 'public'
    check (profile_visibility in ('public','friends','private')),
  bio_visibility text not null default 'public'
    check (bio_visibility in ('public','friends','private')),
  avatar_visibility text not null default 'public'
    check (avatar_visibility in ('public','friends','private')),
  cover_visibility text not null default 'public'
    check (cover_visibility in ('public','friends','private')),
  posts_visibility text not null default 'public'
    check (posts_visibility in ('public','friends','private')),
  photos_visibility text not null default 'public'
    check (photos_visibility in ('public','friends','private')),
  friends_list_visibility text not null default 'public'
    check (friends_list_visibility in ('public','friends','private')),
  default_post_audience text not null default 'public'
    check (default_post_audience in ('public','friends','only_me')),
  updated_at timestamptz not null default now()
);
alter table public.user_profile_privacy
  add column if not exists default_post_audience text not null default 'public'
  check (default_post_audience in ('public','friends','only_me'));
alter table public.user_profile_privacy enable row level security;
revoke all on public.user_profile_privacy from anon, authenticated;
grant select, insert, update on public.user_profile_privacy to authenticated;
drop policy if exists user_profile_privacy_owner_all on public.user_profile_privacy;
create policy user_profile_privacy_owner_all on public.user_profile_privacy
for all to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('profile-media','profile-media',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=5242880,
  allowed_mime_types=array['image/jpeg','image/png','image/webp'];

create or replace function private.is_profile_friend(p_owner uuid)
returns boolean language sql stable security definer set search_path=''
as $$
 select auth.uid() is not null and exists (
  select 1 from public.social_friend_requests fr
  where fr.status='accepted' and
   ((fr.requester_id=auth.uid() and fr.recipient_id=p_owner)
    or (fr.requester_id=p_owner and fr.recipient_id=auth.uid()))
 );
$$;
revoke all on function private.is_profile_friend(uuid) from public,anon,authenticated;
grant execute on function private.is_profile_friend(uuid) to authenticated;

create or replace function private.can_view_profile_field(p_owner uuid,p_field text)
returns boolean language plpgsql stable security definer set search_path=''
as $$
declare v_profile text; v_field text; v_friend boolean;
begin
 if auth.uid() is null then return false; end if;
 if auth.uid()=p_owner then return true; end if;
 select coalesce(profile_visibility,'public'),
  case p_field when 'profile' then 'public' when 'bio' then coalesce(bio_visibility,'public')
   when 'avatar' then coalesce(avatar_visibility,'public')
   when 'cover' then coalesce(cover_visibility,'public')
   when 'posts' then coalesce(posts_visibility,'public')
   when 'photos' then coalesce(photos_visibility,'public')
   when 'friends' then coalesce(friends_list_visibility,'public')
   else 'private' end
 into v_profile,v_field
 from public.user_profile_privacy where user_id=p_owner;
 if not found then v_profile:='public'; v_field:='public'; end if;
 if v_profile='private' or v_field='private' then return false; end if;
 if v_profile='public' and v_field='public' then return true; end if;
 v_friend:=private.is_profile_friend(p_owner);
 return v_friend and (v_profile in ('friends','public')) and (v_field in ('friends','public'));
end;
$$;
revoke all on function private.can_view_profile_field(uuid,text) from public,anon,authenticated;
grant execute on function private.can_view_profile_field(uuid,text) to authenticated;

drop policy if exists profile_media_owner_upload on storage.objects;
create policy profile_media_owner_upload on storage.objects for insert to authenticated
with check (bucket_id='profile-media' and (storage.foldername(name))[1]=(select auth.uid())::text
 and (storage.foldername(name))[2] in ('avatar','cover')
 and lower(storage.extension(name)) in ('jpg','jpeg','png','webp'));
drop policy if exists profile_media_owner_update on storage.objects;
create policy profile_media_owner_update on storage.objects for update to authenticated
using (bucket_id='profile-media' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check (bucket_id='profile-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists profile_media_owner_delete on storage.objects;
create policy profile_media_owner_delete on storage.objects for delete to authenticated
using (bucket_id='profile-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists profile_media_visible_read on storage.objects;
create policy profile_media_visible_read on storage.objects for select to authenticated
using (bucket_id='profile-media' and private.can_view_profile_field(
 (storage.foldername(name))[1]::uuid,
 case (storage.foldername(name))[2] when 'avatar' then 'avatar' when 'cover' then 'cover' else 'private' end
));

drop function if exists public.get_member_profile(text);
create function public.get_member_profile(p_username text)
returns table(user_id uuid,display_name text,username text,bio text,avatar_path text,cover_path text,
 friendship_status text,is_following boolean,can_view_posts boolean,can_view_photos boolean,can_view_friends boolean)
language sql stable security definer set search_path=''
as $$
 select p.id,p.display_name,p.username,
  case when private.can_view_profile_field(p.id,'bio') then p.bio else null end,
  case when private.can_view_profile_field(p.id,'avatar') then p.avatar_path else null end,
  case when private.can_view_profile_field(p.id,'cover') then p.cover_path else null end,
  case when exists(select 1 from public.social_friend_requests f where f.status='accepted'
    and ((f.requester_id=auth.uid() and f.recipient_id=p.id) or (f.requester_id=p.id and f.recipient_id=auth.uid()))) then 'friends'
   when exists(select 1 from public.social_friend_requests f where f.status='pending' and f.requester_id=auth.uid() and f.recipient_id=p.id) then 'request_sent'
   when exists(select 1 from public.social_friend_requests f where f.status='pending' and f.requester_id=p.id and f.recipient_id=auth.uid()) then 'request_received'
   else 'none' end,
  exists(select 1 from public.user_follows f where f.follower_id=auth.uid() and f.following_id=p.id),
  private.can_view_profile_field(p.id,'posts'),
  private.can_view_profile_field(p.id,'photos'),
  private.can_view_profile_field(p.id,'friends')
 from public.user_profiles p
 where auth.uid() is not null and lower(p.username)=lower(trim(leading '@' from btrim(p_username)))
 and p.id<>auth.uid()
 and not exists(select 1 from public.user_blocks b where
  (b.blocker_id=auth.uid() and b.blocked_id=p.id) or (b.blocker_id=p.id and b.blocked_id=auth.uid()))
 and private.can_view_profile_field(p.id,'profile');
$$;
revoke all on function public.get_member_profile(text) from public,anon;
grant execute on function public.get_member_profile(text) to authenticated;

create or replace function private.get_member_friends_impl(p_username text)
returns table(user_id uuid,display_name text,username text,avatar_path text,connected_at timestamptz)
language sql stable security definer set search_path=''
as $fn$
 select p.id,p.display_name,p.username,p.avatar_path,fr.created_at
 from public.user_profiles owner_profile
 join public.social_friend_requests fr on fr.status='accepted'
   and (fr.requester_id=owner_profile.id or fr.recipient_id=owner_profile.id)
 join public.user_profiles p on p.id=case when fr.requester_id=owner_profile.id then fr.recipient_id else fr.requester_id end
 where auth.uid() is not null
   and lower(owner_profile.username)=lower(trim(leading '@' from btrim(p_username)))
   and private.can_view_profile_field(owner_profile.id,'friends')
   and private.can_view_profile_field(p.id,'profile')
   and not exists(select 1 from public.user_blocks b where
     (b.blocker_id=auth.uid() and b.blocked_id=p.id) or
     (b.blocker_id=p.id and b.blocked_id=auth.uid()))
 order by fr.created_at desc
 limit 100;
$fn$;
revoke all on function private.get_member_friends_impl(text) from public,anon,authenticated;
grant execute on function private.get_member_friends_impl(text) to authenticated;

create or replace function public.get_member_friends(p_username text)
returns table(user_id uuid,display_name text,username text,avatar_path text,connected_at timestamptz)
language sql stable security invoker set search_path=''
as $fn$ select * from private.get_member_friends_impl(p_username); $fn$;
revoke all on function public.get_member_friends(text) from public,anon;
grant execute on function public.get_member_friends(text) to authenticated;

-- Enforce profile-level post and photo visibility in addition to feed audience rules.
drop policy if exists home_feed_profile_posts_restrictive on public.home_feed_posts;
create policy home_feed_profile_posts_restrictive on public.home_feed_posts
as restrictive for select to authenticated
using (user_id=(select auth.uid()) or private.can_view_profile_field(user_id,'posts'));

drop policy if exists home_feed_profile_photos_restrictive on storage.objects;
create policy home_feed_profile_photos_restrictive on storage.objects
as restrictive for select to authenticated
using (
 bucket_id<>'home-feed' or exists (
  select 1 from public.home_feed_posts p
  where p.image_path=storage.objects.name
   and (p.user_id=(select auth.uid()) or private.can_view_profile_field(p.user_id,'photos'))
 )
);
commit;
