-- NEXTGEN Design workspace: private temporary projects/assets with enforced 48-hour expiry.
-- Development branch migration only. Exports remain device-only and are never stored here.
begin;

alter table public.design_projects
 add column if not exists last_activity_at timestamptz not null default now(),
 add column if not exists expires_at timestamptz not null default (now() + interval '48 hours');
update public.design_projects set last_activity_at=updated_at,expires_at=updated_at+interval '48 hours';
create index if not exists design_projects_expiry_idx on public.design_projects(expires_at);
drop policy if exists "Users manage own design projects" on public.design_projects;
create policy "Users manage own unexpired design projects" on public.design_projects for all to authenticated
 using(user_id=(select auth.uid()) and expires_at>now())
 with check(user_id=(select auth.uid()) and expires_at>now());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('design-temp','design-temp',false,10485760,array['image/jpeg','image/png','image/webp','image/svg+xml'])
on conflict(id) do update set public=false,file_size_limit=10485760,
 allowed_mime_types=array['image/jpeg','image/png','image/webp','image/svg+xml'];

create table if not exists public.design_project_assets(
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.design_projects(id) on delete cascade,
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 file_name text not null check(char_length(file_name) between 1 and 180),
 object_path text not null unique,
 mime_type text not null check(mime_type in ('image/jpeg','image/png','image/webp','image/svg+xml')),
 byte_size bigint not null check(byte_size between 1 and 10485760),
 created_at timestamptz not null default now()
);
create index if not exists design_project_assets_project_idx on public.design_project_assets(project_id,created_at desc);
alter table public.design_project_assets enable row level security;
create policy user_mfa_aal2_guard on public.design_project_assets
  as restrictive for all to authenticated
  using ((select private.user_mfa_access_allowed()))
  with check ((select private.user_mfa_access_allowed()));
revoke all on public.design_project_assets from anon,authenticated;
grant select,insert,delete on public.design_project_assets to authenticated;
drop policy if exists design_project_assets_owner_all on public.design_project_assets;
create policy design_project_assets_owner_all on public.design_project_assets for all to authenticated
 using(user_id=(select auth.uid()) and exists(select 1 from public.design_projects p where p.id=project_id and p.user_id=(select auth.uid()) and p.expires_at>now()))
 with check(user_id=(select auth.uid()) and exists(select 1 from public.design_projects p where p.id=project_id and p.user_id=(select auth.uid()) and p.expires_at>now()));

drop policy if exists design_temp_owner_upload on storage.objects;
create policy design_temp_owner_upload on storage.objects for insert to authenticated
 with check(bucket_id='design-temp' and (storage.foldername(name))[1]=(select auth.uid())::text and exists(select 1 from public.design_projects p where p.id=(storage.foldername(name))[2]::uuid and p.user_id=(select auth.uid()) and p.expires_at>now()));
drop policy if exists design_temp_owner_read on storage.objects;
create policy design_temp_owner_read on storage.objects for select to authenticated
 using(bucket_id='design-temp' and (storage.foldername(name))[1]=(select auth.uid())::text and exists(select 1 from public.design_project_assets a join public.design_projects p on p.id=a.project_id where a.object_path=name and p.user_id=(select auth.uid()) and p.expires_at>now()));
drop policy if exists design_temp_owner_delete on storage.objects;
create policy design_temp_owner_delete on storage.objects for delete to authenticated
 using(bucket_id='design-temp' and (storage.foldername(name))[1]=(select auth.uid())::text);

create or replace function private.touch_design_project_activity()
returns trigger language plpgsql security definer set search_path=''
as $fn$
begin
 new.updated_at:=now();
 new.last_activity_at:=now();
 new.expires_at:=now()+interval '48 hours';
 return new;
end;
$fn$;
revoke all on function private.touch_design_project_activity() from public,anon,authenticated;
drop trigger if exists design_project_activity_touch on public.design_projects;
create trigger design_project_activity_touch before update on public.design_projects
for each row execute function private.touch_design_project_activity();

create or replace function private.touch_design_project_from_asset()
returns trigger language plpgsql security definer set search_path=''
as $asset$
declare v_project uuid;
begin
 v_project:=case when tg_op='DELETE' then old.project_id else new.project_id end;
 update public.design_projects set updated_at=now(),last_activity_at=now(),expires_at=now()+interval '48 hours'
 where id=v_project;
 if tg_op='DELETE' then return old; else return new; end if;
end;
$asset$;
revoke all on function private.touch_design_project_from_asset() from public,anon,authenticated;
drop trigger if exists design_project_asset_activity_touch on public.design_project_assets;
create trigger design_project_asset_activity_touch after insert or update or delete on public.design_project_assets
for each row execute function private.touch_design_project_from_asset();

create or replace function private.cleanup_expired_design_projects()
returns bigint language plpgsql security definer set search_path=''
as $$
declare v_deleted bigint;
begin
 delete from storage.objects o
 where o.bucket_id='design-temp'
 and exists(select 1 from public.design_project_assets a
   join public.design_projects p on p.id=a.project_id
   where a.object_path=o.name and p.expires_at<=now());
 delete from public.design_projects where expires_at<=now();
 get diagnostics v_deleted=row_count;
 return v_deleted;
end;
$$;
revoke all on function private.cleanup_expired_design_projects() from public,anon,authenticated;

create extension if not exists pg_cron with schema pg_catalog;
do $schedule$
begin
 if not exists(select 1 from cron.job where jobname='nextgen-design-project-expiry') then
  perform cron.schedule('nextgen-design-project-expiry','*/1 * * * *',
   'select private.cleanup_expired_design_projects();');
 end if;
end;
$schedule$;

commit;
