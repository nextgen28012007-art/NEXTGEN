-- NEXTGEN Business workspace membership management.
-- Applied to the active Supabase project on 2026-12-19.

create unique index if not exists business_memberships_one_active_per_user_workspace
 on private.business_memberships(workspace_id,user_id) where revoked_at is null;

create or replace function public.list_business_workspace_members(p_workspace_id uuid)
returns table(membership_id uuid,user_id uuid,email text,display_name text,membership_role text,granted_at timestamptz)
language plpgsql stable security definer set search_path=''
as $$
begin
 if auth.uid() is null or not private.can_manage_business_workspace(p_workspace_id) then
   raise exception 'Workspace permission denied';
 end if;
 return query
 select m.id,m.user_id,u.email,coalesce(p.display_name,''),m.membership_role,m.granted_at
 from private.business_memberships m
 join auth.users u on u.id=m.user_id
 left join public.user_profiles p on p.id=m.user_id
 where m.workspace_id=p_workspace_id and m.revoked_at is null
 order by m.granted_at;
end;
$$;
revoke all on function public.list_business_workspace_members(uuid) from public,anon;
grant execute on function public.list_business_workspace_members(uuid) to authenticated;

create or replace function public.manage_business_workspace_member(
 p_workspace_id uuid,p_email text,p_membership_role text,p_operation text
) returns void language plpgsql security definer set search_path=''
as $$
declare v_actor uuid:=auth.uid(); v_target uuid; v_existing uuid; v_old_role text;
begin
 if v_actor is null then raise exception 'Authentication required'; end if;
 if not exists(select 1 from private.business_workspaces w where w.id=p_workspace_id and w.owner_user_id=v_actor and w.status='active') then
   raise exception 'Only this workspace owner can manage members';
 end if;
 if p_operation not in ('grant','revoke') then raise exception 'Invalid operation'; end if;
 if p_email is null or char_length(btrim(p_email))<5 or char_length(btrim(p_email))>254 then raise exception 'Enter a valid account email'; end if;
 select u.id into v_target from auth.users u
 where lower(u.email)=lower(btrim(p_email)) and u.email_confirmed_at is not null
 limit 1;
 if v_target is null then raise exception 'No confirmed NEXTGEN account found for this email'; end if;
 if v_target=v_actor then raise exception 'Workspace owner is managed separately'; end if;
 select m.id,m.membership_role into v_existing,v_old_role
 from private.business_memberships m
 where m.workspace_id=p_workspace_id and m.user_id=v_target and m.revoked_at is null
 limit 1;
 if p_operation='grant' then
   if p_membership_role not in ('manager','moderator','staff','viewer') then raise exception 'Invalid workspace role'; end if;
   if v_existing is null then
     insert into private.business_memberships(workspace_id,user_id,membership_role,granted_by)
     values(p_workspace_id,v_target,p_membership_role,v_actor);
   else
     update private.business_memberships set membership_role=p_membership_role,granted_by=v_actor,granted_at=now()
     where id=v_existing;
   end if;
 else
   if v_existing is null then raise exception 'Active workspace membership not found'; end if;
   update private.business_memberships set revoked_at=now() where id=v_existing;
 end if;
 insert into private.audit_logs(actor_user_id,action_code,target_type,target_id,metadata)
 values(v_actor,'business.member.'||p_operation,'business_membership',coalesce(v_existing::text,v_target::text),
 jsonb_build_object('workspace_id',p_workspace_id,'target_user_id',v_target,'email',lower(btrim(p_email)),
 'old_role',v_old_role,'new_role',case when p_operation='grant' then p_membership_role else null end));
end;
$$;
revoke all on function public.manage_business_workspace_member(uuid,text,text,text) from public,anon;
grant execute on function public.manage_business_workspace_member(uuid,text,text,text) to authenticated;
