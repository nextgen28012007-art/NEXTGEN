-- NEXTGEN Home Feed Stories: private image/video media, audience checks and 24-hour expiry.
-- Review-only migration. Do not apply to live Supabase without explicit approval.
begin;

create table if not exists public.home_feed_stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  author_label text not null default 'NEXTGEN Member' check (char_length(author_label) between 1 and 60),
  caption text not null default '' check (char_length(caption) <= 500),
  image_path text not null,
  media_type text not null default 'image' check (media_type in ('image','video')),
  audience text not null default 'public' check (audience in ('public','friends','only_me')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  constraint home_feed_stories_image_owner_path check (split_part(image_path, '/', 1) = user_id::text),
  constraint home_feed_stories_expiry_window check (expires_at > created_at and expires_at <= created_at + interval '24 hours')
);

alter table public.home_feed_stories add column if not exists media_type text not null default 'image';
alter table public.home_feed_stories drop constraint if exists home_feed_stories_media_type_check;
alter table public.home_feed_stories add constraint home_feed_stories_media_type_check check (media_type in ('image','video'));

create or replace function public.set_home_feed_story_author_label()
returns trigger language plpgsql security definer set search_path = ''
as $story_author$
begin
  select coalesce(nullif(p.display_name, ''), nullif(p.username, ''), 'NEXTGEN Member')
    into new.author_label from public.user_profiles p where p.id = new.user_id;
  if new.author_label is null then new.author_label := 'NEXTGEN Member'; end if;
  return new;
end;
$story_author$;
revoke all on function public.set_home_feed_story_author_label() from public, anon, authenticated;
drop trigger if exists home_feed_stories_author_label on public.home_feed_stories;
create trigger home_feed_stories_author_label before insert on public.home_feed_stories
for each row execute function public.set_home_feed_story_author_label();

create index if not exists home_feed_stories_active_created_idx on public.home_feed_stories(expires_at, created_at desc, id desc);
create index if not exists home_feed_stories_user_expiry_idx on public.home_feed_stories(user_id, expires_at desc);

create or replace function private.can_view_home_feed_story(p_story_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.home_feed_stories s
    where s.id = p_story_id and s.expires_at > now()
      and (s.user_id = auth.uid() or (
        not private.has_social_block(auth.uid(), s.user_id)
        and (s.audience = 'public' or (s.audience = 'friends' and exists (
          select 1 from public.social_friend_requests f where f.status = 'accepted'
          and ((f.requester_id = auth.uid() and f.recipient_id = s.user_id)
            or (f.requester_id = s.user_id and f.recipient_id = auth.uid()))
        )))
      ))
  );
$$;
revoke all on function private.can_view_home_feed_story(uuid) from public;
grant execute on function private.can_view_home_feed_story(uuid) to anon, authenticated;

alter table public.home_feed_stories enable row level security;
revoke all on public.home_feed_stories from anon, authenticated;
grant select on public.home_feed_stories to anon, authenticated;
grant insert (user_id, caption, image_path, media_type, audience, expires_at) on public.home_feed_stories to authenticated;
grant update (caption, audience) on public.home_feed_stories to authenticated;
grant delete on public.home_feed_stories to authenticated;

drop policy if exists home_feed_stories_visible_read on public.home_feed_stories;
create policy home_feed_stories_visible_read on public.home_feed_stories for select to anon, authenticated
using (private.can_view_home_feed_story(id));
drop policy if exists home_feed_stories_owner_insert on public.home_feed_stories;
create policy home_feed_stories_owner_insert on public.home_feed_stories for insert to authenticated with check (
  user_id = (select auth.uid()) and audience in ('public','friends','only_me')
  and split_part(image_path, '/', 1) = (select auth.uid())::text
  and expires_at > now() and expires_at <= now() + interval '24 hours' and char_length(caption) <= 500
  and media_type in ('image','video')
);
drop policy if exists home_feed_stories_owner_update on public.home_feed_stories;
create policy home_feed_stories_owner_update on public.home_feed_stories for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()) and audience in ('public','friends','only_me') and char_length(caption) <= 500);
drop policy if exists home_feed_stories_owner_delete on public.home_feed_stories;
create policy home_feed_stories_owner_delete on public.home_feed_stories for delete to authenticated
using (user_id = (select auth.uid()));

create table if not exists public.home_feed_story_views (
  story_id uuid not null references public.home_feed_stories(id) on delete cascade,
  viewer_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (story_id, viewer_id)
);
create index if not exists home_feed_story_views_viewer_idx on public.home_feed_story_views(viewer_id, viewed_at desc);
alter table public.home_feed_story_views enable row level security;
revoke all on public.home_feed_story_views from anon, authenticated;
grant select, insert on public.home_feed_story_views to authenticated;
drop policy if exists home_feed_story_views_owner_read on public.home_feed_story_views;
create policy home_feed_story_views_owner_read on public.home_feed_story_views for select to authenticated using (
  viewer_id = (select auth.uid()) or exists (
    select 1 from public.home_feed_stories s where s.id = story_id and s.user_id = (select auth.uid())
  )
);
drop policy if exists home_feed_story_views_viewer_insert on public.home_feed_story_views;
create policy home_feed_story_views_viewer_insert on public.home_feed_story_views for insert to authenticated with check (
  viewer_id = (select auth.uid()) and private.can_view_home_feed_story(story_id)
  and exists (select 1 from public.home_feed_stories s where s.id = story_id and s.user_id <> (select auth.uid()))
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('home-stories', 'home-stories', false, 26214400,
  array['image/jpeg','image/png','image/webp','video/mp4','video/webm'])
on conflict (id) do update set public = false, file_size_limit = 26214400,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','video/mp4','video/webm'];

drop policy if exists home_stories_owner_upload on storage.objects;
create policy home_stories_owner_upload on storage.objects for insert to authenticated with check (
  bucket_id = 'home-stories' and split_part(name, '/', 1) = (select auth.uid())::text
);
drop policy if exists home_stories_visible_read on storage.objects;
create policy home_stories_visible_read on storage.objects for select to anon, authenticated using (
  bucket_id = 'home-stories' and exists (
    select 1 from public.home_feed_stories s where s.image_path = name and private.can_view_home_feed_story(s.id)
  )
);
drop policy if exists home_stories_owner_delete on storage.objects;
create policy home_stories_owner_delete on storage.objects for delete to authenticated using (
  bucket_id = 'home-stories' and split_part(name, '/', 1) = (select auth.uid())::text
);

commit;
