-- NEXTGEN Owner Security Center.
-- Read-only diagnostics, gated by the existing Owner + AAL2 authorization check.
-- This migration is staged for review and is NOT applied to the live project.

begin;

create or replace function private.owner_security_snapshot()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_result jsonb;
begin
  if v_uid is null or not private.is_active_owner() then
    raise exception 'Owner access with verified authenticator required'
      using errcode = '42501';
  end if;

  select jsonb_build_object(
    'database', jsonb_build_object(
      'version', current_setting('server_version'),
      'checked_at', now()
    ),
    'tables', jsonb_build_object(
      'public_total', (
        select count(*) from pg_catalog.pg_class c
        join pg_catalog.pg_namespace n on n.oid = c.relnamespace
        where c.relkind = 'r' and n.nspname = 'public'
      ),
      'public_rls_enabled', (
        select count(*) from pg_catalog.pg_class c
        join pg_catalog.pg_namespace n on n.oid = c.relnamespace
        where c.relkind = 'r' and n.nspname = 'public' and c.relrowsecurity
      ),
      'public_rls_disabled', (
        select count(*) from pg_catalog.pg_class c
        join pg_catalog.pg_namespace n on n.oid = c.relnamespace
        where c.relkind = 'r' and n.nspname = 'public' and not c.relrowsecurity
      ),
      'private_total', (
        select count(*) from pg_catalog.pg_class c
        join pg_catalog.pg_namespace n on n.oid = c.relnamespace
        where c.relkind = 'r' and n.nspname = 'private'
      ),
      'private_rls_enabled', (
        select count(*) from pg_catalog.pg_class c
        join pg_catalog.pg_namespace n on n.oid = c.relnamespace
        where c.relkind = 'r' and n.nspname = 'private' and c.relrowsecurity
      ),
      'private_client_grants', (
        select count(*) from pg_catalog.pg_class c
        join pg_catalog.pg_namespace n on n.oid = c.relnamespace
        where c.relkind = 'r' and n.nspname = 'private'
          and (
            pg_catalog.has_table_privilege('anon', c.oid, 'SELECT')
            or pg_catalog.has_table_privilege('anon', c.oid, 'INSERT')
            or pg_catalog.has_table_privilege('anon', c.oid, 'UPDATE')
            or pg_catalog.has_table_privilege('anon', c.oid, 'DELETE')
            or pg_catalog.has_table_privilege('authenticated', c.oid, 'SELECT')
            or pg_catalog.has_table_privilege('authenticated', c.oid, 'INSERT')
            or pg_catalog.has_table_privilege('authenticated', c.oid, 'UPDATE')
            or pg_catalog.has_table_privilege('authenticated', c.oid, 'DELETE')
          )
      ),
      'public_anon_access_tables', coalesce((
        select jsonb_agg(c.relname order by c.relname)
        from pg_catalog.pg_class c
        join pg_catalog.pg_namespace n on n.oid = c.relnamespace
        where c.relkind = 'r' and n.nspname = 'public'
          and (
            pg_catalog.has_table_privilege('anon', c.oid, 'SELECT')
            or pg_catalog.has_table_privilege('anon', c.oid, 'INSERT')
            or pg_catalog.has_table_privilege('anon', c.oid, 'UPDATE')
            or pg_catalog.has_table_privilege('anon', c.oid, 'DELETE')
          )
      ), '[]'::jsonb)
    ),
    'policies', jsonb_build_object(
      'public_policy_count', (
        select count(*) from pg_catalog.pg_policies where schemaname = 'public'
      ),
      'public_tables_without_policies', (
        select count(*) from pg_catalog.pg_class c
        join pg_catalog.pg_namespace n on n.oid = c.relnamespace
        where c.relkind = 'r' and n.nspname = 'public'
          and c.relrowsecurity
          and not exists (
            select 1 from pg_catalog.pg_policies p
            where p.schemaname = 'public' and p.tablename = c.relname
          )
      ),
      'storage_object_policy_count', (
        select count(*) from pg_catalog.pg_policies
        where schemaname = 'storage' and tablename = 'objects'
      )
    ),
    'functions', jsonb_build_object(
      'public_security_definer_count', (
        select count(*) from pg_catalog.pg_proc p
        join pg_catalog.pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.prosecdef
      ),
      'public_security_definer_functions', coalesce((
        select jsonb_agg(jsonb_build_object(
          'name', p.proname,
          'arguments', pg_catalog.pg_get_function_identity_arguments(p.oid),
          'search_path', coalesce(array_to_string(p.proconfig, ', '), 'database default'),
          'anon_execute', pg_catalog.has_function_privilege('anon', p.oid, 'EXECUTE'),
          'authenticated_execute', pg_catalog.has_function_privilege('authenticated', p.oid, 'EXECUTE')
        ) order by p.proname)
        from pg_catalog.pg_proc p
        join pg_catalog.pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.prosecdef
      ), '[]'::jsonb)
    ),
    'storage', jsonb_build_object(
      'bucket_count', (select count(*) from storage.buckets),
      'buckets', coalesce((
        select jsonb_agg(jsonb_build_object(
          'name', b.name,
          'public', b.public,
          'file_size_limit', b.file_size_limit,
          'allowed_mime_types', b.allowed_mime_types
        ) order by b.name)
        from storage.buckets b
      ), '[]'::jsonb)
    ),
    'audit', jsonb_build_object(
      'total_events', (select count(*) from private.audit_logs),
      'recent_events', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', a.id,
          'actor_user_id', a.actor_user_id,
          'action_code', a.action_code,
          'target_type', a.target_type,
          'target_id', a.target_id,
          'created_at', a.created_at
        ) order by a.created_at desc)
        from (
          select id, actor_user_id, action_code, target_type, target_id, created_at
          from private.audit_logs
          order by created_at desc
          limit 50
        ) a
      ), '[]'::jsonb)
    )
  ) into v_result;

  return v_result;
end;
$function$;

revoke all on function private.owner_security_snapshot() from public, anon, authenticated;
grant execute on function private.owner_security_snapshot() to authenticated;

create or replace function public.owner_security_snapshot()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $function$
  select private.owner_security_snapshot();
$function$;

revoke all on function public.owner_security_snapshot() from public, anon;
grant execute on function public.owner_security_snapshot() to authenticated;

-- Enforce the existing user privacy preference during Messaging directory search.
-- A missing preference row is treated as non-discoverable (default deny).
create or replace function public.search_direct_message_users(p_query text)
returns table(user_id uuid, display_name text, username text)
language sql
stable
security definer
set search_path = ''
as $function$
  select p.id,
         coalesce(nullif(p.display_name, ''), nullif(p.username, ''), 'NEXTGEN user'),
         p.username
    from public.user_profiles p
   where auth.uid() is not null
     and p.id <> auth.uid()
     and length(btrim(coalesce(p_query, ''))) between 2 and 40
     and (
       position(lower(btrim(p_query)) in lower(coalesce(p.display_name, ''))) > 0
       or position(lower(btrim(p_query)) in lower(coalesce(p.username, ''))) > 0
     )
     and exists (
       select 1
         from public.user_privacy_preferences pref
        where pref.user_id = p.id
          and pref.profile_discoverable is true
     )
   order by coalesce(p.display_name, p.username)
   limit 20;
$function$;

revoke all on function public.search_direct_message_users(text) from public, anon;
grant execute on function public.search_direct_message_users(text) to authenticated;

commit;
