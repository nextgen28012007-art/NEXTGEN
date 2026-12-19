-- Exposes only the caller's own active business workspaces.
create or replace function public.list_my_business_workspaces()
returns table(workspace_id uuid,workspace_name text,workspace_slug text,workspace_status text,member_role text)
language sql stable security definer set search_path=''
as $$
 select w.id,w.name,w.slug,w.status,
  case when w.owner_user_id=auth.uid() then 'owner' else m.membership_role end
 from private.business_workspaces w
 left join private.business_memberships m
  on m.workspace_id=w.id and m.user_id=auth.uid() and m.revoked_at is null
 where auth.uid() is not null and w.status='active'
  and (w.owner_user_id=auth.uid() or m.id is not null)
 order by w.created_at desc;
$$;
revoke all on function public.list_my_business_workspaces() from public,anon;
grant execute on function public.list_my_business_workspaces() to authenticated;
