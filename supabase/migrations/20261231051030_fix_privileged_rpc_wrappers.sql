-- Keep the private permission checks authoritative while allowing authenticated callers
-- to reach them through tightly scoped public RPC wrappers.
create or replace function public.can_moderate_community()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.can_moderate_community();
$$;

revoke all on function public.can_moderate_community() from public, anon;
grant execute on function public.can_moderate_community() to authenticated;

create or replace function public.owner_admin_snapshot()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select private.owner_admin_snapshot();
$$;

revoke all on function public.owner_admin_snapshot() from public, anon;
grant execute on function public.owner_admin_snapshot() to authenticated;
