-- Private, owner-only profile and cover images.
alter table public.user_profiles
  add column if not exists cover_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-media', 'profile-media', false, 2097152,
        array['image/jpeg','image/png','image/webp']::text[])
on conflict (id) do update
set public = false,
    file_size_limit = 2097152,
    allowed_mime_types = array['image/jpeg','image/png','image/webp']::text[];

drop policy if exists profile_media_select_own on storage.objects;
create policy profile_media_select_own on storage.objects
for select to authenticated
using (bucket_id = 'profile-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists profile_media_insert_own on storage.objects;
create policy profile_media_insert_own on storage.objects
for insert to authenticated
with check (bucket_id = 'profile-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and lower(storage.extension(name)) = any (array['jpg','jpeg','png','webp']));

drop policy if exists profile_media_update_own on storage.objects;
create policy profile_media_update_own on storage.objects
for update to authenticated
using (bucket_id = 'profile-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'profile-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and lower(storage.extension(name)) = any (array['jpg','jpeg','png','webp']));

drop policy if exists profile_media_delete_own on storage.objects;
create policy profile_media_delete_own on storage.objects
for delete to authenticated
using (bucket_id = 'profile-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text);
