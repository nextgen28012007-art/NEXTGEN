-- Move privileged SECURITY DEFINER implementations out of the exposed public schema.
-- Keep narrow SECURITY INVOKER RPC wrappers for the browser API.
-- Private implementation functions retain auth.uid()/MFA/tenant checks and are not exposed by PostgREST.

begin;

alter function public.assign_platform_role(uuid,text,text) set schema private;
alter function public.assign_user_permission(uuid,text,text) set schema private;
alter function public.can_moderate_community() set schema private;
alter function public.create_business_order(uuid,text,text,text,text,uuid,integer) set schema private;
alter function public.create_business_workspace(text,text) set schema private;
alter function public.list_business_workspace_members(uuid) set schema private;
alter function public.list_my_business_workspaces() set schema private;
alter function public.manage_business_workspace_member(uuid,text,text,text) set schema private;
alter function public.owner_admin_snapshot() set schema private;
alter function public.review_community_report(uuid,text,text) set schema private;
alter function public.update_business_order_status(uuid,text) set schema private;

create or replace function public.assign_platform_role(target_user_id uuid,target_role_code text,operation text)
returns jsonb language sql security invoker set search_path to ''
as $function$ select private.assign_platform_role(target_user_id,target_role_code,operation); $function$;

create or replace function public.assign_user_permission(target_user_id uuid,target_permission_code text,operation text)
returns jsonb language sql security invoker set search_path to ''
as $function$ select private.assign_user_permission(target_user_id,target_permission_code,operation); $function$;

create or replace function public.can_moderate_community()
returns boolean language sql stable security invoker set search_path to ''
as $function$ select private.can_moderate_community(); $function$;

create or replace function public.create_business_order(
 p_workspace_id uuid,p_customer_name text,p_customer_phone text,p_customer_email text,
 p_delivery_address text,p_product_id uuid,p_quantity integer
)
returns uuid language sql security invoker set search_path to ''
as $function$
 select private.create_business_order(
  p_workspace_id,p_customer_name,p_customer_phone,p_customer_email,
  p_delivery_address,p_product_id,p_quantity
 );
$function$;

create or replace function public.create_business_workspace(p_name text,p_slug text)
returns uuid language sql security invoker set search_path to ''
as $function$ select private.create_business_workspace(p_name,p_slug); $function$;

create or replace function public.list_business_workspace_members(p_workspace_id uuid)
returns table(
 membership_id uuid,user_id uuid,email text,display_name text,
 membership_role text,granted_at timestamptz
)
language sql stable security invoker set search_path to ''
as $function$ select * from private.list_business_workspace_members(p_workspace_id); $function$;

create or replace function public.list_my_business_workspaces()
returns table(
 workspace_id uuid,workspace_name text,workspace_slug text,
 workspace_status text,member_role text
)
language sql stable security invoker set search_path to ''
as $function$ select * from private.list_my_business_workspaces(); $function$;

create or replace function public.manage_business_workspace_member(
 p_workspace_id uuid,p_email text,p_membership_role text,p_operation text
)
returns void language sql security invoker set search_path to ''
as $function$ select private.manage_business_workspace_member(p_workspace_id,p_email,p_membership_role,p_operation); $function$;

create or replace function public.owner_admin_snapshot()
returns jsonb language sql stable security invoker set search_path to ''
as $function$ select private.owner_admin_snapshot(); $function$;

create or replace function public.review_community_report(
 target_report_id uuid,new_status text,review_note text default null
)
returns jsonb language sql security invoker set search_path to ''
as $function$ select private.review_community_report(target_report_id,new_status,review_note); $function$;

create or replace function public.update_business_order_status(p_order_id uuid,p_new_status text)
returns void language sql security invoker set search_path to ''
as $function$ select private.update_business_order_status(p_order_id,p_new_status); $function$;

revoke all on function private.assign_platform_role(uuid,text,text) from public,anon;
revoke all on function private.assign_user_permission(uuid,text,text) from public,anon;
revoke all on function private.can_moderate_community() from public,anon;
revoke all on function private.create_business_order(uuid,text,text,text,text,uuid,integer) from public,anon;
revoke all on function private.create_business_workspace(text,text) from public,anon;
revoke all on function private.list_business_workspace_members(uuid) from public,anon;
revoke all on function private.list_my_business_workspaces() from public,anon;
revoke all on function private.manage_business_workspace_member(uuid,text,text,text) from public,anon;
revoke all on function private.owner_admin_snapshot() from public,anon;
revoke all on function private.review_community_report(uuid,text,text) from public,anon;
revoke all on function private.update_business_order_status(uuid,text) from public,anon;

grant execute on function private.assign_platform_role(uuid,text,text) to authenticated;
grant execute on function private.assign_user_permission(uuid,text,text) to authenticated;
grant execute on function private.can_moderate_community() to authenticated;
grant execute on function private.create_business_order(uuid,text,text,text,text,uuid,integer) to authenticated;
grant execute on function private.create_business_workspace(text,text) to authenticated;
grant execute on function private.list_business_workspace_members(uuid) to authenticated;
grant execute on function private.list_my_business_workspaces() to authenticated;
grant execute on function private.manage_business_workspace_member(uuid,text,text,text) to authenticated;
grant execute on function private.owner_admin_snapshot() to authenticated;
grant execute on function private.review_community_report(uuid,text,text) to authenticated;
grant execute on function private.update_business_order_status(uuid,text) to authenticated;

revoke all on function public.assign_platform_role(uuid,text,text) from public,anon;
revoke all on function public.assign_user_permission(uuid,text,text) from public,anon;
revoke all on function public.can_moderate_community() from public,anon;
revoke all on function public.create_business_order(uuid,text,text,text,text,uuid,integer) from public,anon;
revoke all on function public.create_business_workspace(text,text) from public,anon;
revoke all on function public.list_business_workspace_members(uuid) from public,anon;
revoke all on function public.list_my_business_workspaces() from public,anon;
revoke all on function public.manage_business_workspace_member(uuid,text,text,text) from public,anon;
revoke all on function public.owner_admin_snapshot() from public,anon;
revoke all on function public.review_community_report(uuid,text,text) from public,anon;
revoke all on function public.update_business_order_status(uuid,text) from public,anon;

grant execute on function public.assign_platform_role(uuid,text,text) to authenticated;
grant execute on function public.assign_user_permission(uuid,text,text) to authenticated;
grant execute on function public.can_moderate_community() to authenticated;
grant execute on function public.create_business_order(uuid,text,text,text,text,uuid,integer) to authenticated;
grant execute on function public.create_business_workspace(text,text) to authenticated;
grant execute on function public.list_business_workspace_members(uuid) to authenticated;
grant execute on function public.list_my_business_workspaces() to authenticated;
grant execute on function public.manage_business_workspace_member(uuid,text,text,text) to authenticated;
grant execute on function public.owner_admin_snapshot() to authenticated;
grant execute on function public.review_community_report(uuid,text,text) to authenticated;
grant execute on function public.update_business_order_status(uuid,text) to authenticated;

commit;
