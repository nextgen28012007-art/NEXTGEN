-- Business workspace completion: immutable inventory movement history and issued sales invoices.
-- Development branch migration only. Apply only after review/approval.
begin;

create table if not exists public.business_inventory_movements (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references private.business_workspaces(id) on delete cascade,
 product_id uuid not null references public.business_products(id) on delete restrict,
 changed_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
 quantity_before integer not null check(quantity_before>=0),
 quantity_after integer not null check(quantity_after>=0),
 quantity_delta integer not null,
 reason text not null check(char_length(btrim(reason)) between 3 and 300),
 created_at timestamptz not null default now(),
 constraint business_inventory_movements_delta_check check(quantity_after-quantity_before=quantity_delta)
);
create index if not exists business_inventory_movements_workspace_created_idx
 on public.business_inventory_movements(workspace_id,created_at desc);
create index if not exists business_inventory_movements_product_created_idx
 on public.business_inventory_movements(product_id,created_at desc);
alter table public.business_inventory_movements enable row level security;
revoke all on public.business_inventory_movements from anon,authenticated;
grant select on public.business_inventory_movements to authenticated;
drop policy if exists business_inventory_movements_read on public.business_inventory_movements;
create policy business_inventory_movements_read on public.business_inventory_movements
 for select to authenticated using(private.can_access_business_workspace(workspace_id));

create or replace function private.log_business_inventory_change()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_reason text;
begin
 if new.stock_quantity is distinct from old.stock_quantity then
  v_reason:=nullif(current_setting('app.business_inventory_reason',true),'');
  if v_reason is null then v_reason:='Product stock quantity updated'; end if;
  insert into public.business_inventory_movements(
   workspace_id,product_id,changed_by,quantity_before,quantity_after,quantity_delta,reason
  ) values(
   new.workspace_id,new.id,auth.uid(),
   old.stock_quantity,new.stock_quantity,new.stock_quantity-old.stock_quantity,v_reason
  );
 end if;
 return new;
end;
$$;
revoke all on function private.log_business_inventory_change() from public,anon,authenticated;

drop trigger if exists business_inventory_movement_log on public.business_products;
create trigger business_inventory_movement_log after update of stock_quantity on public.business_products
for each row execute function private.log_business_inventory_change();

create or replace function public.adjust_business_inventory(
 p_workspace_id uuid,p_product_id uuid,p_quantity_delta integer,p_reason text
) returns integer language plpgsql security definer set search_path=''
as $$
declare v_before integer;v_after integer;
begin
  perform private.require_aal2_if_enrolled();
 if auth.uid() is null or not private.can_manage_business_workspace(p_workspace_id) then
  raise exception 'Workspace manager permission required';
 end if;
 if p_quantity_delta=0 or p_quantity_delta < -1000000 or p_quantity_delta > 1000000 then
  raise exception 'Invalid stock adjustment';
 end if;
 if char_length(btrim(coalesce(p_reason,''))) not between 3 and 300 then
  raise exception 'A reason between 3 and 300 characters is required';
 end if;
 select stock_quantity into v_before from public.business_products
  where id=p_product_id and workspace_id=p_workspace_id for update;
 if not found then raise exception 'Product not found in this workspace'; end if;
 v_after:=v_before+p_quantity_delta;
 if v_after<0 then raise exception 'Stock cannot become negative'; end if;
 perform set_config('app.business_inventory_reason',btrim(p_reason),true);
 update public.business_products set stock_quantity=v_after,updated_at=now()
  where id=p_product_id and workspace_id=p_workspace_id;
 return v_after;
end;
$$;
revoke all on function public.adjust_business_inventory(uuid,uuid,integer,text) from public,anon;
grant execute on function public.adjust_business_inventory(uuid,uuid,integer,text) to authenticated;

create table if not exists public.business_invoices (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references private.business_workspaces(id) on delete cascade,
 order_id uuid not null references public.business_orders(id) on delete restrict,
 invoice_number bigint not null,
 status text not null default 'issued' check(status in ('issued','void')),
 customer_name text not null,
 customer_phone text not null,
 customer_email text,
 billing_address text not null default '',
 subtotal numeric(12,2) not null check(subtotal>=0),
 currency_code text not null default 'BDT' check(currency_code ~ '^[A-Z]{3}$'),
 issued_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
 issued_at timestamptz not null default now(),
 created_at timestamptz not null default now(),
 unique(workspace_id,invoice_number),
 unique(order_id)
);
create table if not exists public.business_invoice_items (
 id uuid primary key default gen_random_uuid(),
 invoice_id uuid not null references public.business_invoices(id) on delete cascade,
 workspace_id uuid not null references private.business_workspaces(id) on delete cascade,
 product_name text not null,
 quantity integer not null check(quantity>0),
 unit_price numeric(12,2) not null check(unit_price>=0),
 line_total numeric(12,2) not null check(line_total>=0)
);
create index if not exists business_invoices_workspace_issued_idx on public.business_invoices(workspace_id,issued_at desc);
create index if not exists business_invoice_items_invoice_idx on public.business_invoice_items(invoice_id);
alter table public.business_invoices enable row level security;
alter table public.business_invoice_items enable row level security;
create policy user_mfa_aal2_guard on public.business_inventory_movements
  as restrictive for all to authenticated
  using ((select private.user_mfa_access_allowed()))
  with check ((select private.user_mfa_access_allowed()));
create policy user_mfa_aal2_guard on public.business_invoices
  as restrictive for all to authenticated
  using ((select private.user_mfa_access_allowed()))
  with check ((select private.user_mfa_access_allowed()));
create policy user_mfa_aal2_guard on public.business_invoice_items
  as restrictive for all to authenticated
  using ((select private.user_mfa_access_allowed()))
  with check ((select private.user_mfa_access_allowed()));
revoke all on public.business_invoices,public.business_invoice_items from anon,authenticated;
grant select on public.business_invoices,public.business_invoice_items to authenticated;
drop policy if exists business_invoices_read on public.business_invoices;
create policy business_invoices_read on public.business_invoices for select to authenticated
 using(private.can_access_business_workspace(workspace_id));
drop policy if exists business_invoice_items_read on public.business_invoice_items;
create policy business_invoice_items_read on public.business_invoice_items for select to authenticated
 using(private.can_access_business_workspace(workspace_id));

create or replace function public.issue_business_invoice(p_workspace_id uuid,p_order_id uuid)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_order public.business_orders%rowtype;v_customer public.business_customers%rowtype;
 v_invoice_id uuid;v_invoice_no bigint;v_currency text:='BDT';
begin
  perform private.require_aal2_if_enrolled();
 if auth.uid() is null or not private.can_manage_business_workspace(p_workspace_id) then
  raise exception 'Workspace manager permission required';
 end if;
 perform pg_advisory_xact_lock(hashtextextended(p_workspace_id::text,0));
 select * into v_order from public.business_orders
  where id=p_order_id and workspace_id=p_workspace_id for update;
 if not found then raise exception 'Order not found'; end if;
 if v_order.status not in ('confirmed','processing','shipped','completed') then
  raise exception 'Only confirmed orders can be invoiced';
 end if;
 if exists(select 1 from public.business_invoices where order_id=p_order_id) then
  raise exception 'An invoice already exists for this order';
 end if;
 select * into v_customer from public.business_customers
  where id=v_order.customer_id and workspace_id=p_workspace_id;
 if not found then raise exception 'Order customer not found'; end if;
 select coalesce((select currency_code from public.business_store_profiles where workspace_id=p_workspace_id),'BDT') into v_currency;
 select coalesce(max(invoice_number),0)+1 into v_invoice_no
  from public.business_invoices where workspace_id=p_workspace_id;
 insert into public.business_invoices(workspace_id,order_id,invoice_number,status,customer_name,
  customer_phone,customer_email,billing_address,subtotal,currency_code,issued_by)
 values(p_workspace_id,p_order_id,v_invoice_no,'issued',v_customer.full_name,v_customer.phone,
  v_customer.email,coalesce(nullif(v_order.delivery_address,''),v_customer.address),
  v_order.subtotal,v_currency,auth.uid())
 returning id into v_invoice_id;
 insert into public.business_invoice_items(invoice_id,workspace_id,product_name,quantity,unit_price,line_total)
 select v_invoice_id,p_workspace_id,product_name,quantity,unit_price,coalesce(line_total,quantity*unit_price)
 from public.business_order_items where order_id=p_order_id and workspace_id=p_workspace_id;
 if not found then raise exception 'Order has no invoiceable line items'; end if;
 return v_invoice_id;
end;
$$;
revoke all on function public.issue_business_invoice(uuid,uuid) from public,anon;
grant execute on function public.issue_business_invoice(uuid,uuid) to authenticated;

commit;
