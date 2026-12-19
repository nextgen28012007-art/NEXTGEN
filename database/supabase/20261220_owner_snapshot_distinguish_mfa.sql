-- Applied 2026-12-20. Distinguish missing Owner role from missing MFA.
create or replace function private.owner_admin_snapshot()
returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare v_uid uuid:=auth.uid(); v_result jsonb;
begin
 if v_uid is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if not exists(select 1 from private.user_role_assignments ura where ura.user_id=v_uid and ura.role_code='owner' and ura.revoked_at is null) then
  raise exception 'Owner access required' using errcode='42501';
 end if;
 if not private.has_verified_mfa() then
  raise exception 'MFA verification required for Owner console' using errcode='42501';
 end if;
 select jsonb_build_object(
  'stats',jsonb_build_object(
   'users',(select count(*) from auth.users),
   'verified_users',(select count(*) from auth.users where email_confirmed_at is not null),
   'active_roles',(select count(*) from private.user_role_assignments where revoked_at is null),
   'business_workspaces',(select count(*) from private.business_workspaces where status='active'),
   'audit_events',(select count(*) from private.audit_logs)
  ),
  'roles',coalesce((select jsonb_agg(jsonb_build_object('code',r.code,'display_name',r.display_name,'description',r.description) order by r.code) from private.roles r),'[]'::jsonb),
  'permissions',coalesce((select jsonb_agg(jsonb_build_object('code',p.code,'description',p.description) order by p.code) from private.permissions p),'[]'::jsonb),
  'users',coalesce((select jsonb_agg(u.row_data order by u.created_at desc) from (
   select au.created_at,jsonb_build_object(
    'id',au.id,'email',au.email,'email_confirmed',(au.email_confirmed_at is not null),'created_at',au.created_at,
    'display_name',up.display_name,'username',up.username,
    'roles',coalesce((select jsonb_agg(ura.role_code order by ura.role_code) from private.user_role_assignments ura where ura.user_id=au.id and ura.revoked_at is null),'[]'::jsonb),
    'permissions',coalesce((select jsonb_agg(upp.permission_code order by upp.permission_code) from private.user_permission_grants upp where upp.user_id=au.id and upp.revoked_at is null),'[]'::jsonb)
   ) as row_data from auth.users au left join public.user_profiles up on up.id=au.id
   order by au.created_at desc limit 100
  ) u),'[]'::jsonb),
  'recent_audit',coalesce((select jsonb_agg(a.row_data order by a.created_at desc) from (
   select al.created_at,jsonb_build_object('id',al.id,'actor_user_id',al.actor_user_id,'action_code',al.action_code,
    'target_type',al.target_type,'target_id',al.target_id,'metadata',al.metadata,'created_at',al.created_at) as row_data
   from private.audit_logs al order by al.created_at desc limit 20
  ) a),'[]'::jsonb)
 ) into v_result;
 return v_result;
end;
$function$;
revoke all on function private.owner_admin_snapshot() from public,anon;
grant execute on function private.owner_admin_snapshot() to authenticated;
