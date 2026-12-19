-- NEXTGEN Business service profiles and secure order status transitions.
-- Applied to the active Supabase project on 2026-12-19.

create table if not exists public.business_service_profiles (
 workspace_id uuid primary key references private.business_workspaces(id) on delete cascade,
 provider_name text not null default '' check (char_length(provider_name)<=160),
 category text not null default '' check (char_length(category)<=100),
 description text not null default '' check (char_length(description)<=3000),
 contact_phone text not null default '' check (char_length(contact_phone)<=40),
 service_location text not null default '' check (char_length(service_location)<=300),
 updated_at timestamptz not null default now()
);
alter table public.business_service_profiles enable row level security;
drop policy if exists "Business members read service profiles" on public.business_service_profiles;
create policy "Business members read service profiles" on public.business_service_profiles
 for select to authenticated using ((select private.can_access_business_workspace(workspace_id)));
drop policy if exists "Business managers write service profiles" on public.business_service_profiles;
create policy "Business managers write service profiles" on public.business_service_profiles
 for all to authenticated using ((select private.can_manage_business_workspace(workspace_id)))
 with check ((select private.can_manage_business_workspace(workspace_id)));
grant select,insert,update,delete on public.business_service_profiles to authenticated;

create or replace function public.update_business_order_status(p_order_id uuid,p_new_status text)
returns void language plpgsql security definer set search_path=''
as $$
declare v_order public.business_orders%rowtype;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if p_new_status not in ('confirmed','processing','shipped','completed','cancelled') then
   raise exception 'Invalid order status';
 end if;
 select * into v_order from public.business_orders where id=p_order_id for update;
 if not found then raise exception 'Order not found'; end if;
 if not private.can_manage_business_workspace(v_order.workspace_id) then
   raise exception 'Workspace permission denied';
 end if;
 if v_order.status=p_new_status then return; end if;
 if not (
   (v_order.status='pending' and p_new_status in ('confirmed','cancelled')) or
   (v_order.status='confirmed' and p_new_status in ('processing','cancelled')) or
   (v_order.status='processing' and p_new_status in ('shipped','cancelled')) or
   (v_order.status='shipped' and p_new_status='completed')
 ) then raise exception 'This order status transition is not allowed'; end if;
 if p_new_status='cancelled' then
   update public.business_products p
   set stock_quantity=p.stock_quantity+x.qty, updated_at=now()
   from (
     select product_id,sum(quantity)::integer as qty
     from public.business_order_items where order_id=p_order_id
     group by product_id
   ) x
   where p.id=x.product_id and p.workspace_id=v_order.workspace_id;
 end if;
 update public.business_orders set status=p_new_status,updated_at=now() where id=p_order_id;
 insert into private.audit_logs(actor_user_id,action_code,target_type,target_id,metadata)
 values(auth.uid(),'business.order.status_changed','business_order',p_order_id::text,
   jsonb_build_object('from',v_order.status,'to',p_new_status,'workspace_id',v_order.workspace_id));
end;
$$;
revoke all on function public.update_business_order_status(uuid,text) from public,anon;
grant execute on function public.update_business_order_status(uuid,text) to authenticated;
