-- NEXTGEN account preferences, session inventory, and opt-in MFA enforcement.
-- Commit to the development branch first. Review and apply only through the approved migration workflow.
begin;

create table if not exists public.user_account_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  color_mode text not null default 'light'
    check (color_mode in ('light','system')),
  high_contrast boolean not null default false,
  reduced_motion boolean not null default false,
  text_scale text not null default 'normal'
    check (text_scale in ('normal','large')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.user_account_preferences enable row level security;
revoke all on public.user_account_preferences from anon, authenticated;
grant select, insert, update on public.user_account_preferences to authenticated;
drop policy if exists user_account_preferences_owner_select on public.user_account_preferences;
create policy user_account_preferences_owner_select
  on public.user_account_preferences for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists user_account_preferences_owner_insert on public.user_account_preferences;
create policy user_account_preferences_owner_insert
  on public.user_account_preferences for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists user_account_preferences_owner_update on public.user_account_preferences;
create policy user_account_preferences_owner_update
  on public.user_account_preferences for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Only return the caller's own Auth session metadata. Never expose refresh tokens.
create or replace function public.get_my_auth_sessions()
returns table (
  session_id uuid,
  created_at timestamptz,
  last_activity_at timestamptz,
  refreshed_at timestamp without time zone,
  assurance_level text,
  user_agent text,
  ip_address inet,
  is_current boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.created_at, s.updated_at, s.refreshed_at, s.aal::text,
         s.user_agent, s.ip,
         s.id = nullif((select auth.jwt() ->> 'session_id'), '')::uuid
  from auth.sessions s
  where s.user_id = (select auth.uid())
    and (s.not_after is null or s.not_after > now())
  order by s.updated_at desc;
$$;
revoke all on function public.get_my_auth_sessions() from public, anon;
grant execute on function public.get_my_auth_sessions() to authenticated;

-- A verified MFA factor opts that account into AAL2 protection across public RLS tables.
create schema if not exists private;
create or replace function private.user_mfa_access_allowed()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    not exists (
      select 1
      from auth.mfa_factors f
      where f.user_id = (select auth.uid())
        and f.status::text = 'verified'
    )
    or coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2';
$$;
revoke all on function private.user_mfa_access_allowed() from public, anon;
grant execute on function private.user_mfa_access_allowed() to authenticated;

-- Restrictive policies compose with existing ownership policies; they never grant access.
do $$
declare t record;
begin
  for t in
    select n.nspname as schema_name, c.relname as table_name
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r','p')
      and c.relrowsecurity = true
  loop
    execute format('drop policy if exists user_mfa_aal2_guard on %I.%I', t.schema_name, t.table_name);
    execute format(
      'create policy user_mfa_aal2_guard on %I.%I as restrictive for all to authenticated using ((select private.user_mfa_access_allowed())) with check ((select private.user_mfa_access_allowed()))',
      t.schema_name, t.table_name
    );
  end loop;
end
$$;

commit;
