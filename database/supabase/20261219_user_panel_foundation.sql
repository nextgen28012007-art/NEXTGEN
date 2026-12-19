-- Applied to the active NEXTGEN Supabase project on 2026-12-19.
-- User Panel profile and private activity foundation.
alter table public.user_profiles
  add column if not exists phone_number text,
  add column if not exists bio text;

create table if not exists public.account_activity (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  action_code text not null check (action_code in (
    'account.signup','account.signin','account.signout','profile.updated',
    'settings.updated','password.reset_requested'
  )),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.account_activity enable row level security;
revoke all on public.account_activity from anon;
grant select, insert on public.account_activity to authenticated;
grant usage, select on sequence public.account_activity_id_seq to authenticated;

drop policy if exists "Users read own account activity" on public.account_activity;
create policy "Users read own account activity"
on public.account_activity for select to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own account activity" on public.account_activity;
create policy "Users insert own account activity"
on public.account_activity for insert to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own profile" on public.user_profiles;
create policy "Users update own profile"
on public.user_profiles for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

grant select, update on public.user_profiles to authenticated;
