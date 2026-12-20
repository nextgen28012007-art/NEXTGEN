-- Consolidate overlapping RLS policies without broadening access.
-- Keep workspace writes MFA-gated and remove direct write policies where the
-- authenticated role has no table write grant (orders and order items).
begin;

-- Business tables: managers can write; all active workspace members can read.
-- can_manage_business_workspace() is a subset of can_access_business_workspace()
-- and requires AAL2.
drop policy if exists "Business managers write customers" on public.business_customers;
create policy "Business managers insert customers"
  on public.business_customers for insert to authenticated
  with check ((select private.can_manage_business_workspace(workspace_id)));
create policy "Business managers update customers"
  on public.business_customers for update to authenticated
  using ((select private.can_manage_business_workspace(workspace_id)))
  with check ((select private.can_manage_business_workspace(workspace_id)));
create policy "Business managers delete customers"
  on public.business_customers for delete to authenticated
  using ((select private.can_manage_business_workspace(workspace_id)));

drop policy if exists "Business managers write products" on public.business_products;
create policy "Business managers insert products"
  on public.business_products for insert to authenticated
  with check ((select private.can_manage_business_workspace(workspace_id)));
create policy "Business managers update products"
  on public.business_products for update to authenticated
  using ((select private.can_manage_business_workspace(workspace_id)))
  with check ((select private.can_manage_business_workspace(workspace_id)));
create policy "Business managers delete products"
  on public.business_products for delete to authenticated
  using ((select private.can_manage_business_workspace(workspace_id)));

drop policy if exists "Business managers update store profiles" on public.business_store_profiles;
create policy "Business managers insert store profiles"
  on public.business_store_profiles for insert to authenticated
  with check ((select private.can_manage_business_workspace(workspace_id)));
create policy "Business managers update store profiles"
  on public.business_store_profiles for update to authenticated
  using ((select private.can_manage_business_workspace(workspace_id)))
  with check ((select private.can_manage_business_workspace(workspace_id)));
create policy "Business managers delete store profiles"
  on public.business_store_profiles for delete to authenticated
  using ((select private.can_manage_business_workspace(workspace_id)));

drop policy if exists "Business managers write service profiles" on public.business_service_profiles;
create policy "Business managers insert service profiles"
  on public.business_service_profiles for insert to authenticated
  with check ((select private.can_manage_business_workspace(workspace_id)));
create policy "Business managers update service profiles"
  on public.business_service_profiles for update to authenticated
  using ((select private.can_manage_business_workspace(workspace_id)))
  with check ((select private.can_manage_business_workspace(workspace_id)));
create policy "Business managers delete service profiles"
  on public.business_service_profiles for delete to authenticated
  using ((select private.can_manage_business_workspace(workspace_id)));

-- Orders and order items are written only through the atomic SECURITY DEFINER
-- business RPCs. Authenticated has SELECT only, so these ALL policies were inert
-- for writes and redundant with the member SELECT policies.
drop policy if exists "Business managers write orders" on public.business_orders;
drop policy if exists "Business managers write order items" on public.business_order_items;

-- Reporters can read their own reports; MFA-verified community moderators can
-- read the moderation queue. A single policy avoids permissive-policy overlap.
drop policy if exists "Community moderators read reports" on public.community_reports;
drop policy if exists "Users read own community reports" on public.community_reports;
create policy "Reporters and moderators read reports"
  on public.community_reports for select to authenticated
  using (
    (select auth.uid()) = reporter_id
    or (select private.can_moderate_community())
  );

-- Combine account-request SELECT policies. Owner access still requires AAL2.
drop policy if exists "Owner reads all account requests" on public.user_account_requests;
drop policy if exists "Users read own account requests" on public.user_account_requests;
create policy "Users and Owner read account requests"
  on public.user_account_requests for select to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.is_active_owner())
  );

-- Users may cancel only their own pending request and may not forge review data.
-- Owner may move pending/reviewing requests to reviewing/rejected only with a
-- timestamp and note. Column-level UPDATE grants keep user_id immutable.
drop policy if exists "Owner reviews account requests" on public.user_account_requests;
drop policy if exists "Users cancel own pending account requests" on public.user_account_requests;
create policy "Users cancel or Owner reviews account requests"
  on public.user_account_requests for update to authenticated
  using (
    ((select auth.uid()) = user_id and status = 'pending')
    or ((select private.is_active_owner()) and status in ('pending','reviewing'))
  )
  with check (
    (
      (select auth.uid()) = user_id
      and status = 'cancelled'
      and reviewed_at is null
      and reviewer_note is null
    )
    or (
      (select private.is_active_owner())
      and status in ('reviewing','rejected')
      and reviewed_at is not null
      and reviewer_note is not null
      and char_length(reviewer_note) <= 1000
    )
  );

commit;
