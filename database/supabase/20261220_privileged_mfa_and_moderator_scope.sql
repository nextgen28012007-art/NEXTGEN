-- NEXTGEN security hardening: require verified MFA for platform-wide privileged actions.
-- Moderator accounts are workspace-scoped and cannot receive platform-wide permissions.
-- Applied to the active NEXTGEN Supabase project on 2026-12-20.

create or replace function private.has_verified_mfa()
returns boolean
language sql
stable
set search_path to ''
as $function$
  select coalesce(auth.jwt() ->> 'aal' = 'aal2', false);
$function$;

revoke all on function private.has_verified_mfa() from public, anon;
grant execute on function private.has_verified_mfa() to authenticated;

create or replace function private.is_active_owner()
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select auth.uid() is not null
    and private.has_verified_mfa()
    and exists (
      select 1
      from private.user_role_assignments ura
      where ura.user_id = auth.uid()
        and ura.role_code = 'owner'
        and ura.revoked_at is null
    );
$function$;

revoke all on function private.is_active_owner() from public, anon;
grant execute on function private.is_active_owner() to authenticated;

create or replace function private.can_manage_business_workspace(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select auth.uid() is not null
    and private.has_verified_mfa()
    and exists (
      select 1 from private.business_workspaces w
      where w.id = p_workspace_id
        and w.status = 'active'
        and (
          w.owner_user_id = auth.uid()
          or exists (
            select 1 from private.business_memberships m
            where m.workspace_id = w.id
              and m.user_id = auth.uid()
              and m.revoked_at is null
              and m.membership_role in ('manager','moderator','staff')
          )
        )
    );
$function$;

revoke all on function private.can_manage_business_workspace(uuid) from public, anon;
grant execute on function private.can_manage_business_workspace(uuid) to authenticated;

create or replace function public.can_moderate_community()
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select auth.uid() is not null
    and private.has_verified_mfa()
    and (
      private.is_active_owner()
      or (
        exists (
          select 1
          from private.user_role_assignments ura
          where ura.user_id = auth.uid()
            and ura.role_code in ('super_admin','admin')
            and ura.revoked_at is null
        )
        and exists (
          select 1
          from private.user_permission_grants g
          where g.user_id = auth.uid()
            and g.permission_code = 'community.moderate'
            and g.revoked_at is null
        )
      )
    );
$function$;

revoke all on function public.can_moderate_community() from public, anon;
grant execute on function public.can_moderate_community() to authenticated;

create or replace function public.assign_platform_role(
  target_user_id uuid,
  target_role_code text,
  operation text
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  actor_id uuid := auth.uid();
  actor_is_owner boolean := false;
  actor_is_authorized_super_admin boolean := false;
  existing_assignment_id uuid;
  changed_count integer := 0;
begin
  if actor_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not private.has_verified_mfa() then
    raise exception 'MFA verification required for platform role changes' using errcode = '42501';
  end if;

  if target_user_id is null or target_user_id = actor_id then
    raise exception 'Invalid target user' using errcode = '22023';
  end if;

  if operation is null or operation not in ('grant', 'revoke') then
    raise exception 'Invalid operation' using errcode = '22023';
  end if;

  if target_role_code is null or target_role_code not in ('super_admin', 'admin', 'moderator', 'member') then
    raise exception 'Role cannot be assigned through this endpoint' using errcode = '22023';
  end if;

  actor_is_owner := private.is_active_owner();

  if not actor_is_owner then
    select exists (
      select 1
      from private.user_role_assignments ura
      join private.user_permission_grants upg on upg.user_id = ura.user_id
      where ura.user_id = actor_id
        and ura.role_code = 'super_admin'
        and ura.revoked_at is null
        and upg.permission_code = 'roles.assign'
        and upg.revoked_at is null
    ) into actor_is_authorized_super_admin;
  end if;

  if not actor_is_owner and not actor_is_authorized_super_admin then
    raise exception 'Insufficient permission' using errcode = '42501';
  end if;

  if actor_is_authorized_super_admin and target_role_code not in ('moderator', 'member') then
    raise exception 'Super Admin may only manage Moderator or Member roles' using errcode = '42501';
  end if;

  if not exists (select 1 from auth.users u where u.id = target_user_id) then
    raise exception 'Target user not found' using errcode = '22023';
  end if;

  select ura.id into existing_assignment_id
  from private.user_role_assignments ura
  where ura.user_id = target_user_id
    and ura.role_code = target_role_code
    and ura.revoked_at is null
  limit 1;

  if operation = 'grant' then
    if existing_assignment_id is not null then
      return pg_catalog.jsonb_build_object('ok', true, 'status', 'already_assigned');
    end if;

    insert into private.user_role_assignments (user_id, role_code, granted_by)
    values (target_user_id, target_role_code, actor_id);
    changed_count := 1;
  else
    update private.user_role_assignments
       set revoked_at = pg_catalog.now()
     where user_id = target_user_id
       and role_code = target_role_code
       and revoked_at is null;
    get diagnostics changed_count = row_count;
  end if;

  insert into private.audit_logs (actor_user_id, action_code, target_type, target_id, metadata)
  values (
    actor_id,
    'platform.role.' || operation,
    'user',
    target_user_id::text,
    pg_catalog.jsonb_build_object('role_code', target_role_code, 'changed_count', changed_count)
  );

  return pg_catalog.jsonb_build_object('ok', true, 'status', 'completed', 'changed_count', changed_count);
end;
$function$;

revoke all on function public.assign_platform_role(uuid,text,text) from public, anon;
grant execute on function public.assign_platform_role(uuid,text,text) to authenticated;

create or replace function public.assign_user_permission(
  target_user_id uuid,
  target_permission_code text,
  operation text
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  actor_id uuid := auth.uid();
  existing_grant_id uuid;
  changed_count integer := 0;
begin
  if actor_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not private.has_verified_mfa() then
    raise exception 'MFA verification required for permission changes' using errcode = '42501';
  end if;

  if target_user_id is null or target_user_id = actor_id then
    raise exception 'Invalid target user' using errcode = '22023';
  end if;

  if operation is null or operation not in ('grant', 'revoke') then
    raise exception 'Invalid operation' using errcode = '22023';
  end if;

  if target_permission_code is null
     or not exists (select 1 from private.permissions p where p.code = target_permission_code) then
    raise exception 'Unknown permission' using errcode = '22023';
  end if;

  if not private.is_active_owner() then
    raise exception 'Only an MFA-verified Owner can delegate explicit permissions' using errcode = '42501';
  end if;

  if not exists (select 1 from auth.users u where u.id = target_user_id) then
    raise exception 'Target user not found' using errcode = '22023';
  end if;

  if operation = 'grant' and not exists (
    select 1
    from private.user_role_assignments ura
    where ura.user_id = target_user_id
      and ura.role_code in ('super_admin','admin')
      and ura.revoked_at is null
  ) then
    raise exception 'Platform-wide permissions can only be granted to Admin or Super Admin accounts; Moderators remain workspace-scoped'
      using errcode = '42501';
  end if;

  select upg.id into existing_grant_id
  from private.user_permission_grants upg
  where upg.user_id = target_user_id
    and upg.permission_code = target_permission_code
    and upg.revoked_at is null
  limit 1;

  if operation = 'grant' then
    if existing_grant_id is not null then
      return pg_catalog.jsonb_build_object('ok', true, 'status', 'already_granted');
    end if;

    insert into private.user_permission_grants (user_id, permission_code, granted_by)
    values (target_user_id, target_permission_code, actor_id);
    changed_count := 1;
  else
    update private.user_permission_grants
       set revoked_at = pg_catalog.now()
     where user_id = target_user_id
       and permission_code = target_permission_code
       and revoked_at is null;
    get diagnostics changed_count = row_count;
  end if;

  insert into private.audit_logs (actor_user_id, action_code, target_type, target_id, metadata)
  values (
    actor_id,
    'platform.permission.' || operation,
    'user',
    target_user_id::text,
    pg_catalog.jsonb_build_object('permission_code', target_permission_code, 'changed_count', changed_count)
  );

  return pg_catalog.jsonb_build_object('ok', true, 'status', 'completed', 'changed_count', changed_count);
end;
$function$;

revoke all on function public.assign_user_permission(uuid,text,text) from public, anon;
grant execute on function public.assign_user_permission(uuid,text,text) to authenticated;

create or replace function public.owner_admin_snapshot()
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not private.is_active_owner() then
    raise exception 'Owner access requires an active Owner role and verified authenticator (AAL2)'
      using errcode = '42501';
  end if;

  select jsonb_build_object(
    'stats', jsonb_build_object(
      'users', (select count(*) from auth.users),
      'verified_users', (select count(*) from auth.users where email_confirmed_at is not null),
      'active_roles', (select count(*) from private.user_role_assignments where revoked_at is null),
      'business_workspaces', (select count(*) from private.business_workspaces where status = 'active'),
      'audit_events', (select count(*) from private.audit_logs)
    ),
    'roles', coalesce((
      select jsonb_agg(jsonb_build_object('code', r.code, 'display_name', r.display_name, 'description', r.description) order by r.code)
      from private.roles r
    ), '[]'::jsonb),
    'permissions', coalesce((
      select jsonb_agg(jsonb_build_object('code', p.code, 'description', p.description) order by p.code)
      from private.permissions p
    ), '[]'::jsonb),
    'users', coalesce((
      select jsonb_agg(u.row_data order by u.created_at desc)
      from (
        select
          au.created_at,
          jsonb_build_object(
            'id', au.id,
            'email', au.email,
            'email_confirmed', (au.email_confirmed_at is not null),
            'created_at', au.created_at,
            'display_name', up.display_name,
            'username', up.username,
            'roles', coalesce((
              select jsonb_agg(ura.role_code order by ura.role_code)
              from private.user_role_assignments ura
              where ura.user_id = au.id and ura.revoked_at is null
            ), '[]'::jsonb),
            'permissions', coalesce((
              select jsonb_agg(upp.permission_code order by upp.permission_code)
              from private.user_permission_grants upp
              where upp.user_id = au.id and upp.revoked_at is null
            ), '[]'::jsonb)
          ) as row_data
        from auth.users au
        left join public.user_profiles up on up.id = au.id
        order by au.created_at desc
        limit 100
      ) u
    ), '[]'::jsonb),
    'recent_audit', coalesce((
      select jsonb_agg(a.row_data order by a.created_at desc)
      from (
        select
          al.created_at,
          jsonb_build_object(
            'id', al.id,
            'actor_user_id', al.actor_user_id,
            'action_code', al.action_code,
            'target_type', al.target_type,
            'target_id', al.target_id,
            'metadata', al.metadata,
            'created_at', al.created_at
          ) as row_data
        from private.audit_logs al
        order by al.created_at desc
        limit 20
      ) a
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$function$;

revoke all on function public.owner_admin_snapshot() from public, anon;
grant execute on function public.owner_admin_snapshot() to authenticated;

create or replace function public.manage_business_workspace_member(
  p_workspace_id uuid,
  p_email text,
  p_membership_role text,
  p_operation text
)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_actor uuid := auth.uid();
  v_target uuid;
  v_existing uuid;
  v_old_role text;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not private.has_verified_mfa() then
    raise exception 'MFA verification required for business team administration' using errcode = '42501';
  end if;

  if not exists (
    select 1 from private.business_workspaces w
    where w.id = p_workspace_id
      and w.owner_user_id = v_actor
      and w.status = 'active'
  ) then
    raise exception 'Only this workspace owner can manage members' using errcode = '42501';
  end if;

  if p_operation not in ('grant','revoke') then
    raise exception 'Invalid operation' using errcode = '22023';
  end if;
  if p_email is null or char_length(btrim(p_email)) < 5 or char_length(btrim(p_email)) > 254 then
    raise exception 'Enter a valid account email' using errcode = '22023';
  end if;

  select u.id into v_target
  from auth.users u
  where lower(u.email) = lower(btrim(p_email))
    and u.email_confirmed_at is not null
  limit 1;

  if v_target is null then
    raise exception 'No confirmed NEXTGEN account found for this email' using errcode = '22023';
  end if;
  if v_target = v_actor then
    raise exception 'Workspace owner is managed separately' using errcode = '22023';
  end if;

  select m.id,m.membership_role into v_existing,v_old_role
  from private.business_memberships m
  where m.workspace_id = p_workspace_id
    and m.user_id = v_target
    and m.revoked_at is null
  limit 1;

  if p_operation = 'grant' then
    if p_membership_role not in ('manager','moderator','staff','viewer') then
      raise exception 'Invalid workspace role' using errcode = '22023';
    end if;
    if v_existing is null then
      insert into private.business_memberships(workspace_id,user_id,membership_role,granted_by)
      values(p_workspace_id,v_target,p_membership_role,v_actor);
    else
      update private.business_memberships
         set membership_role = p_membership_role,
             granted_by = v_actor,
             granted_at = now()
       where id = v_existing;
    end if;
  else
    if v_existing is null then
      raise exception 'Active workspace membership not found' using errcode = 'P0002';
    end if;
    update private.business_memberships set revoked_at = now() where id = v_existing;
  end if;

  insert into private.audit_logs(actor_user_id,action_code,target_type,target_id,metadata)
  values(
    v_actor,
    'business.member.' || p_operation,
    'business_membership',
    coalesce(v_existing::text,v_target::text),
    jsonb_build_object(
      'workspace_id',p_workspace_id,
      'target_user_id',v_target,
      'email',lower(btrim(p_email)),
      'old_role',v_old_role,
      'new_role',case when p_operation='grant' then p_membership_role else null end
    )
  );
end;
$function$;

revoke all on function public.manage_business_workspace_member(uuid,text,text,text) from public, anon;
grant execute on function public.manage_business_workspace_member(uuid,text,text,text) to authenticated;
