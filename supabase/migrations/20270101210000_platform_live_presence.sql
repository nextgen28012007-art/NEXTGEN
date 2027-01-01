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
