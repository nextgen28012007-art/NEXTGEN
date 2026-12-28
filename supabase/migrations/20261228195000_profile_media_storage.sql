-- NEXTGEN profile and cover photo storage.
-- Additive only: review and explicitly approve before applying to live Supabase.
begin;

alter table public.user_profiles
  add column if not exists cover_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-media', 'profile-media', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Public profile media can be fetched by URL; this does not permit object listing.
-- Uploads are restricted to the authenticated user's own folder.
drop policy if exists profile_media_owner_insert on storage.objects;
create policy profile_media_owner_insert
on storage.objects for insert to authenticated
with check (
  bucket_id = 'profile-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and lower(storage.extension(name)) in ('jpg','jpeg','png','webp')
);

-- A narrow SELECT policy is needed by Storage for owner-only removal operations.
-- It exposes only the signed-in user's own objects to authenticated requests.
drop policy if exists profile_media_owner_select on storage.objects;
create policy profile_media_owner_select
on storage.objects for select to authenticated
using (
  bucket_id = 'profile-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists profile_media_owner_delete on storage.objects;
create policy profile_media_owner_delete
on storage.objects for delete to authenticated
using (
  bucket_id = 'profile-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

commit;
