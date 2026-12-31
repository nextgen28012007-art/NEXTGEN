-- Keep the exposed RPC entry points as SECURITY INVOKER wrappers.
-- The private implementations remain SECURITY DEFINER and enforce auth.uid(),
-- role/permission checks, and verified MFA before returning privileged data.

create or replace function public.can_moderate_community()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $function$
  select private.can_moderate_community();
$function$;

create or replace function public.owner_admin_snapshot()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $function$
  select private.owner_admin_snapshot();
$function$;

revoke all on function public.can_moderate_community() from public, anon;
revoke all on function public.owner_admin_snapshot() from public, anon;
grant execute on function public.can_moderate_community() to authenticated, service_role;
grant execute on function public.owner_admin_snapshot() to authenticated, service_role;
