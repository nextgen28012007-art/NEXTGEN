-- NEXTGEN account preferences, self-session inventory, and opt-in MFA enforcement.
-- Development-branch migration only. Review and apply through the approved migration workflow.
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

create schema if not exists private;

-- A verified factor opts the account into AAL2 for direct table access and RPCs.
create or replace function private.user_mfa_access_allowed()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    not exists (
      select 1 from auth.mfa_factors f
      where f.user_id = (select auth.uid())
        and f.status::text = 'verified'
    )
    or coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2';
$$;
revoke all on function private.user_mfa_access_allowed() from public, anon;
grant execute on function private.user_mfa_access_allowed() to authenticated;

create or replace function private.require_aal2_if_enrolled()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.user_mfa_access_allowed() then
    raise exception using
      errcode = '42501',
      message = 'MFA_REQUIRED',
      detail = 'Complete authenticator verification before continuing.';
  end if;
end;
$$;
revoke all on function private.require_aal2_if_enrolled() from public, anon;
grant execute on function private.require_aal2_if_enrolled() to authenticated;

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

-- Storage objects are outside the public schema, so add the same restrictive AAL2 gate.
drop policy if exists user_mfa_aal2_guard on storage.objects;
create policy user_mfa_aal2_guard on storage.objects
  as restrictive for all to authenticated
  using ((select private.user_mfa_access_allowed()))
  with check ((select private.user_mfa_access_allowed()));

-- Auth session inventory: caller's own sessions only; no refresh/access tokens are returned.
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
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return query
    select s.id, s.created_at, s.updated_at, s.refreshed_at, s.aal::text,
           s.user_agent, s.ip,
           s.id = nullif((select auth.jwt() ->> 'session_id'), '')::uuid
    from auth.sessions s
    where s.user_id = (select auth.uid())
      and (s.not_after is null or s.not_after > now())
    order by s.updated_at desc;
end;
$$;
revoke all on function public.get_my_auth_sessions() from public, anon;
grant execute on function public.get_my_auth_sessions() to authenticated;

-- Apply the same opt-in AAL2 requirement to public RPCs that call SECURITY DEFINER
-- implementations in the non-exposed private schema. Direct RLS policies alone do not
-- protect data reads/writes performed inside those SECURITY DEFINER implementations.
create or replace function public.assign_platform_role(target_user_id uuid, target_role_code text, operation text)
returns jsonb language plpgsql set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return private.assign_platform_role(target_user_id,target_role_code,operation);
end;
$$;

create or replace function public.assign_user_permission(target_user_id uuid, target_permission_code text, operation text)
returns jsonb language plpgsql set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return private.assign_user_permission(target_user_id,target_permission_code,operation);
end;
$$;

create or replace function public.can_moderate_community()
returns boolean language plpgsql stable set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return private.can_moderate_community();
end;
$$;

create or replace function public.consume_ai_request()
returns jsonb language plpgsql set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return private.consume_ai_request();
end;
$$;

create or replace function public.create_business_order(
  p_workspace_id uuid,p_customer_name text,p_customer_phone text,p_customer_email text,
  p_delivery_address text,p_product_id uuid,p_quantity integer
)
returns uuid language plpgsql set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return private.create_business_order(p_workspace_id,p_customer_name,p_customer_phone,p_customer_email,p_delivery_address,p_product_id,p_quantity);
end;
$$;

create or replace function public.create_business_workspace(p_name text,p_slug text)
returns uuid language plpgsql set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return private.create_business_workspace(p_name,p_slug);
end;
$$;

create or replace function public.create_direct_conversation(p_target_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_conversation_id uuid;
  v_pair_key text;
begin
  perform private.require_aal2_if_enrolled();
  if v_me is null then raise exception 'Authentication required'; end if;
  if p_target_user_id is null or p_target_user_id = v_me then
    raise exception 'Choose another NEXTGEN user';
  end if;
  if not exists (select 1 from public.user_profiles p where p.id = p_target_user_id) then
    raise exception 'NEXTGEN user not found';
  end if;
  if private.has_social_block(v_me, p_target_user_id) then
    raise exception 'This conversation is not available';
  end if;

  v_pair_key := least(v_me::text, p_target_user_id::text) || ':' ||
                greatest(v_me::text, p_target_user_id::text);
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_pair_key, 0));

  select m1.conversation_id into v_conversation_id
    from public.direct_conversation_members m1
    join public.direct_conversation_members m2
      on m2.conversation_id = m1.conversation_id
   where m1.user_id = v_me and m2.user_id = p_target_user_id
     and (select count(*) from public.direct_conversation_members mx
           where mx.conversation_id = m1.conversation_id) = 2
   limit 1;

  if v_conversation_id is null then
    insert into public.direct_conversations default values
      returning id into v_conversation_id;
    insert into public.direct_conversation_members(conversation_id, user_id)
    values (v_conversation_id, v_me), (v_conversation_id, p_target_user_id);
  end if;
  return v_conversation_id;
end;
$$;

create or replace function public.get_social_counts()
returns table(friends bigint,incoming_requests bigint,followers bigint,following bigint,blocked bigint)
language plpgsql stable set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return query select * from private.get_social_counts_impl();
end;
$$;

create or replace function public.list_business_workspace_members(p_workspace_id uuid)
returns table(membership_id uuid,user_id uuid,email text,display_name text,membership_role text,granted_at timestamptz)
language plpgsql stable set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return query select * from private.list_business_workspace_members(p_workspace_id);
end;
$$;

create or replace function public.list_direct_conversations()
returns table(conversation_id uuid,other_user_id uuid,display_name text,username text,last_message text,last_message_at timestamptz,unread_count bigint)
language plpgsql stable set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return query select * from private.list_direct_conversations_impl();
end;
$$;

create or replace function public.list_my_business_workspaces()
returns table(workspace_id uuid,workspace_name text,workspace_slug text,workspace_status text,member_role text)
language plpgsql stable set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return query select * from private.list_my_business_workspaces();
end;
$$;

create or replace function public.list_payment_requests(p_limit integer default 100)
returns jsonb language plpgsql stable set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return private.list_payment_requests(p_limit);
end;
$$;

create or replace function public.list_social_people(p_list text,p_limit integer default 50,p_offset integer default 0)
returns table(user_id uuid,display_name text,username text,avatar_path text,connected_at timestamptz,is_following boolean)
language plpgsql stable set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return query select * from private.list_social_people_impl(p_list,p_limit,p_offset);
end;
$$;

create or replace function public.list_social_requests(p_direction text,p_limit integer default 50,p_offset integer default 0)
returns table(request_id uuid,user_id uuid,display_name text,username text,avatar_path text,created_at timestamptz)
language plpgsql stable set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return query select * from private.list_social_requests_impl(p_direction,p_limit,p_offset);
end;
$$;

create or replace function public.manage_business_workspace_member(
  p_workspace_id uuid,p_email text,p_membership_role text,p_operation text
)
returns void language plpgsql set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  perform private.manage_business_workspace_member(p_workspace_id,p_email,p_membership_role,p_operation);
end;
$$;

create or replace function public.owner_admin_snapshot()
returns jsonb language plpgsql stable set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return private.owner_admin_snapshot();
end;
$$;

create or replace function public.review_community_report(target_report_id uuid,new_status text,review_note text default null)
returns jsonb language plpgsql set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return private.review_community_report(target_report_id,new_status,review_note);
end;
$$;

create or replace function public.review_payment_request(target_request_id uuid,decision text,review_note text default null)
returns jsonb language plpgsql set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return private.review_payment_request(target_request_id,decision,review_note);
end;
$$;

create or replace function public.search_direct_message_users(p_query text)
returns table(user_id uuid,display_name text,username text)
language plpgsql stable set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return query select * from private.search_direct_message_users_impl(p_query);
end;
$$;

create or replace function public.search_social_users(p_query text)
returns table(user_id uuid,display_name text,username text,avatar_path text,friendship_status text,is_following boolean,is_followed_by boolean)
language plpgsql stable set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return query select * from private.search_social_users_impl(p_query);
end;
$$;

create or replace function public.submit_subscription_payment(p_plan_code text,p_provider text,p_customer_reference text)
returns uuid language plpgsql set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return private.submit_subscription_payment(p_plan_code,p_provider,p_customer_reference);
end;
$$;

create or replace function public.update_business_order_status(p_order_id uuid,p_new_status text)
returns void language plpgsql set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  perform private.update_business_order_status(p_order_id,p_new_status);
end;
$$;


-- Branch-only profile and paginated-search SECURITY DEFINER RPCs also need
-- explicit AAL checks because their internal queries bypass ordinary table RLS.
create or replace function public.search_social_users_page(
  p_query text,p_limit integer default 20,p_offset integer default 0
)
returns table(
  user_id uuid,display_name text,username text,avatar_path text,
  friendship_status text,is_following boolean,is_followed_by boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return query
  select p.id,
    coalesce(nullif(p.display_name,''),nullif(p.username,''),'NEXTGEN Member'),
    p.username,p.avatar_path,
    case
      when exists(select 1 from public.social_friend_requests fr where fr.status='accepted'
        and ((fr.requester_id=auth.uid() and fr.recipient_id=p.id) or (fr.requester_id=p.id and fr.recipient_id=auth.uid()))) then 'friends'
      when exists(select 1 from public.social_friend_requests fr where fr.status='pending' and fr.requester_id=auth.uid() and fr.recipient_id=p.id) then 'request_sent'
      when exists(select 1 from public.social_friend_requests fr where fr.status='pending' and fr.requester_id=p.id and fr.recipient_id=auth.uid()) then 'request_received'
      else 'none' end,
    exists(select 1 from public.user_follows f where f.follower_id=auth.uid() and f.following_id=p.id),
    exists(select 1 from public.user_follows f where f.follower_id=p.id and f.following_id=auth.uid())
  from public.user_profiles p
  where auth.uid() is not null and p.id<>auth.uid()
    and length(pg_catalog.ltrim(pg_catalog.btrim(coalesce(p_query,'')),'@')) between 2 and 40
    and (pg_catalog.strpos(pg_catalog.lower(coalesce(p.display_name,'')),pg_catalog.lower(pg_catalog.ltrim(pg_catalog.btrim(p_query),'@')))>0
      or pg_catalog.strpos(pg_catalog.lower(coalesce(p.username,'')),pg_catalog.lower(pg_catalog.ltrim(pg_catalog.btrim(p_query),'@')))>0)
    and not private.has_social_block(auth.uid(),p.id)
    and private.can_view_profile_field(p.id,'profile')
  order by pg_catalog.lower(coalesce(p.display_name,p.username,'')),p.id
  limit least(greatest(coalesce(p_limit,20),1),50)
  offset greatest(coalesce(p_offset,0),0);
end;
$$;

create or replace function public.get_member_profile(p_username text)
returns table(
  user_id uuid,display_name text,username text,bio text,avatar_path text,cover_path text,
  friendship_status text,is_following boolean,can_view_posts boolean,can_view_photos boolean,
  can_view_friends boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_aal2_if_enrolled();
  return query
  select p.id,p.display_name,p.username,
    case when private.can_view_profile_field(p.id,'bio') then p.bio else null end,
    case when private.can_view_profile_field(p.id,'avatar') then p.avatar_path else null end,
    case when private.can_view_profile_field(p.id,'cover') then p.cover_path else null end,
    case when exists(select 1 from public.social_friend_requests f where f.status='accepted'
      and ((f.requester_id=auth.uid() and f.recipient_id=p.id) or (f.requester_id=p.id and f.recipient_id=auth.uid()))) then 'friends'
      when exists(select 1 from public.social_friend_requests f where f.status='pending' and f.requester_id=auth.uid() and f.recipient_id=p.id) then 'request_sent'
      when exists(select 1 from public.social_friend_requests f where f.status='pending' and f.requester_id=p.id and f.recipient_id=auth.uid()) then 'request_received'
      else 'none' end,
    exists(select 1 from public.user_follows f where f.follower_id=auth.uid() and f.following_id=p.id),
    private.can_view_profile_field(p.id,'posts'),
    private.can_view_profile_field(p.id,'photos'),
    private.can_view_profile_field(p.id,'friends')
  from public.user_profiles p
  where auth.uid() is not null
    and lower(p.username)=lower(trim(leading '@' from btrim(p_username)))
    and p.id<>auth.uid()
    and not exists(select 1 from public.user_blocks b where
      (b.blocker_id=auth.uid() and b.blocked_id=p.id) or (b.blocker_id=p.id and b.blocked_id=auth.uid()))
    and private.can_view_profile_field(p.id,'profile');
end;
$$;

commit;
