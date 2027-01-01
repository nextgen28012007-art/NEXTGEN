-- Live platform presence: stores only authenticated user, random session ID,
-- platform category and heartbeat timestamp. No IP, device fingerprint or location.
create table if not exists public.platform_presence (
  session_id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null check (platform in ('web','android')),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists platform_presence_last_seen_platform_idx
  on public.platform_presence (platform, last_seen_at desc);
create index if not exists platform_presence_user_last_seen_idx
  on public.platform_presence (user_id, last_seen_at desc);

alter table public.platform_presence enable row level security;
alter table public.platform_presence force row level security;
revoke all on table public.platform_presence from public, anon, authenticated;
grant all on table public.platform_presence to service_role;

comment on table public.platform_presence is
  'Short-lived presence heartbeats. Accessible only to server-side service role after user/Owner authorization.';
comment on column public.platform_presence.session_id is
  'Random per-tab/app-session UUID; not a device fingerprint.';
comment on column public.platform_presence.platform is
  'web for browser sessions; android only when native app explicitly identifies itself.';


-- Small authorization-only RPC avoids running the full Owner dashboard snapshot
-- every 15 seconds just to check presence analytics access.
create or replace function private.owner_presence_authorized()
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if not exists (
    select 1 from private.user_role_assignments ura
    where ura.user_id = v_uid
      and ura.role_code = 'owner'
      and ura.revoked_at is null
  ) then
    raise exception 'Owner access required' using errcode = '42501';
  end if;
  if not private.has_verified_mfa() then
    raise exception 'MFA verification required for Owner console' using errcode = '42501';
  end if;
  return true;
end;
$function$;

create or replace function public.owner_presence_authorized()
returns boolean
language sql
stable
set search_path = ''
as $function$
  select private.owner_presence_authorized();
$function$;

revoke all on function public.owner_presence_authorized() from public, anon;
grant execute on function public.owner_presence_authorized() to authenticated;

revoke all on function private.owner_presence_authorized() from public, anon;
grant execute on function private.owner_presence_authorized() to authenticated;
