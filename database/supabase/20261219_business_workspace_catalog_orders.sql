-- NEXTGEN Business backend foundation (2026-12-19)
-- Tenant access is checked in PostgreSQL; Moderator memberships remain workspace-scoped.

create or replace function private.can_access_business_workspace(p_workspace_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
 select auth.uid() is not null and exists (
  select 1 from private.business_workspaces w
  where w.id=p_workspace_id and w.status='active'
   and (w.owner_user_id=auth.uid() or exists (
    select 1 from private.business_memberships m
    where m.workspace_id=w.id and m.user_id=auth.uid() and m.revoked_at is null
   ))
 );
$$;

create or replace function private.can_manage_business_workspace(p_workspace_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
 select auth.uid() is not null and exists (
  select 1 from private.business_workspaces w
  where w.id=p_workspace_id and w.status='active'
   and (w.owner_user_id=auth.uid() or exists (
    select 1 from private.business_memberships m
    where m.workspace_id=w.id and m.user_id=auth.uid() and m.revoked_at is null
      and m.membership_role in ('manager','moderator','staff')
   ))
 );
$$;
revoke all on function private.can_access_business_workspace(uuid) from public,anon;
revoke all on function private.can_manage_business_workspace(uuid) from public,anon;
grant usage on schema private to authenticated;
grant execute on function private.can_access_business_workspace(uuid) to authenticated;
grant execute on function private.can_manage_business_workspace(uuid) to authenticated;

create table public.business_store_profiles(
 workspace_id uuid primary key references private.business_workspaces(id) on delete cascade,
 tagline text not null default '' check(char_length(tagline)<=160),
 description text not null default '' check(char_length(description)<=3000),
 contact_email text, contact_phone text,
 address text not null default '' check(char_length(address)<=500),
 currency_code text not null default 'BDT' check(currency_code in ('BDT','USD','INR','EUR')),
 delivery_method text not null default 'customer_arrangement'
  check(delivery_method in ('customer_arrangement','store_delivery','pickup','third_party')),
 updated_at timestamptz not null default now()
);
create table public.business_products(
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references private.business_workspaces(id) on delete cascade,
 sku text, name text not null check(char_length(name) between 1 and 160),
 category text not null default '' check(char_length(category)<=100),
 description text not null default '' check(char_length(description)<=3000),
 unit_price numeric(12,2) not null check(unit_price>=0),
 stock_quantity integer not null default 0 check(stock_quantity>=0),
 low_stock_threshold integer not null default 5 check(low_stock_threshold>=0),
 is_active boolean not null default true, created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(), unique(workspace_id,sku)
);
create index business_products_workspace_idx on public.business_products(workspace_id,created_at desc);
create table public.business_customers(
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references private.business_workspaces(id) on delete cascade,
 full_name text not null check(char_length(full_name) between 1 and 160),
 phone text not null check(char_length(phone) between 3 and 40),
 email text, address text not null default '' check(char_length(address)<=500),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(workspace_id,phone)
);
create index business_customers_workspace_idx on public.business_customers(workspace_id,created_at desc);
create table public.business_orders(
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references private.business_workspaces(id) on delete cascade,
 customer_id uuid not null references public.business_customers(id),
 order_number bigint generated always as identity,
 status text not null default 'pending' check(status in ('pending','confirmed','processing','shipped','completed','cancelled')),
 payment_status text not null default 'unpaid' check(payment_status in ('unpaid','paid','refunded')),
 subtotal numeric(12,2) not null default 0 check(subtotal>=0),
 delivery_address text not null default '' check(char_length(delivery_address)<=500),
 created_by uuid not null default auth.uid() references auth.users(id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index business_orders_workspace_idx on public.business_orders(workspace_id,created_at desc);
create table public.business_order_items(
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.business_orders(id) on delete cascade,
 workspace_id uuid not null references private.business_workspaces(id) on delete cascade,
 product_id uuid not null references public.business_products(id),
 product_name text not null, quantity integer not null check(quantity>0),
 unit_price numeric(12,2) not null check(unit_price>=0),
 line_total numeric(12,2) generated always as(quantity*unit_price) stored
);
create index business_order_items_order_idx on public.business_order_items(order_id);

alter table public.business_store_profiles enable row level security;
alter table public.business_products enable row level security;
alter table public.business_customers enable row level security;
alter table public.business_orders enable row level security;
alter table public.business_order_items enable row level security;

create policy "Business members read store profiles" on public.business_store_profiles for select to authenticated using((select private.can_access_business_workspace(workspace_id)));
create policy "Business managers write store profiles" on public.business_store_profiles for all to authenticated using((select private.can_manage_business_workspace(workspace_id))) with check((select private.can_manage_business_workspace(workspace_id)));
create policy "Business members read products" on public.business_products for select to authenticated using((select private.can_access_business_workspace(workspace_id)));
create policy "Business managers write products" on public.business_products for all to authenticated using((select private.can_manage_business_workspace(workspace_id))) with check((select private.can_manage_business_workspace(workspace_id)));
create policy "Business members read customers" on public.business_customers for select to authenticated using((select private.can_access_business_workspace(workspace_id)));
create policy "Business managers write customers" on public.business_customers for all to authenticated using((select private.can_manage_business_workspace(workspace_id))) with check((select private.can_manage_business_workspace(workspace_id)));
create policy "Business members read orders" on public.business_orders for select to authenticated using((select private.can_access_business_workspace(workspace_id)));
create policy "Business managers write orders" on public.business_orders for all to authenticated using((select private.can_manage_business_workspace(workspace_id))) with check((select private.can_manage_business_workspace(workspace_id)));
create policy "Business members read order items" on public.business_order_items for select to authenticated using((select private.can_access_business_workspace(workspace_id)));
create policy "Business managers write order items" on public.business_order_items for all to authenticated using((select private.can_manage_business_workspace(workspace_id))) with check(
 (select private.can_manage_business_workspace(workspace_id))
 and exists(select 1 from public.business_orders o where o.id=order_id and o.workspace_id=business_order_items.workspace_id)
 and exists(select 1 from public.business_products p where p.id=product_id and p.workspace_id=business_order_items.workspace_id)
);
grant select,insert,update,delete on public.business_store_profiles,public.business_products,public.business_customers,public.business_orders,public.business_order_items to authenticated;

create or replace function public.create_business_workspace(p_name text,p_slug text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=auth.uid(); v_id uuid;
begin
 if v_user is null then raise exception 'Authentication required'; end if;
 if p_name is null or char_length(btrim(p_name)) not between 2 and 100 then raise exception 'Workspace name must be 2 to 100 characters'; end if;
 if p_slug is null or p_slug !~ '^[a-z0-9](?:[a-z0-9-]{1,48}[a-z0-9])$' then raise exception 'Invalid workspace slug'; end if;
 insert into private.business_workspaces(owner_user_id,name,slug) values(v_user,btrim(p_name),p_slug) returning id into v_id;
 insert into public.business_store_profiles(workspace_id) values(v_id);
 insert into private.audit_logs(actor_user_id,action_code,target_type,target_id,metadata)
 values(v_user,'business.workspace.created','business_workspace',v_id::text,jsonb_build_object('name',btrim(p_name),'slug',p_slug));
 return v_id;
end;
$$;
revoke all on function public.create_business_workspace(text,text) from public,anon;
grant execute on function public.create_business_workspace(text,text) to authenticated;

create or replace function public.create_business_order(
 p_workspace_id uuid,p_customer_name text,p_customer_phone text,p_customer_email text,
 p_delivery_address text,p_product_id uuid,p_quantity integer
) returns uuid language plpgsql security definer set search_path=''
as $$
declare v_user uuid:=auth.uid(); v_product public.business_products%rowtype; v_customer uuid; v_order uuid;
begin
 if v_user is null then raise exception 'Authentication required'; end if;
 if not private.can_manage_business_workspace(p_workspace_id) then raise exception 'Workspace permission denied'; end if;
 if p_quantity is null or p_quantity<1 or p_quantity>10000 then raise exception 'Invalid quantity'; end if;
 if p_customer_name is null or char_length(btrim(p_customer_name)) not between 1 and 160 then raise exception 'Customer name required'; end if;
 if p_customer_phone is null or char_length(btrim(p_customer_phone)) not between 3 and 40 then raise exception 'Customer phone required'; end if;
 select * into v_product from public.business_products
  where id=p_product_id and workspace_id=p_workspace_id and is_active=true for update;
 if not found then raise exception 'Product not found'; end if;
 if v_product.stock_quantity<p_quantity then raise exception 'Insufficient stock'; end if;
 insert into public.business_customers(workspace_id,full_name,phone,email,address)
 values(p_workspace_id,btrim(p_customer_name),btrim(p_customer_phone),nullif(btrim(p_customer_email),''),coalesce(p_delivery_address,''))
 on conflict(workspace_id,phone) do update set full_name=excluded.full_name,
 email=coalesce(excluded.email,public.business_customers.email),
 address=case when excluded.address='' then public.business_customers.address else excluded.address end,
 updated_at=now() returning id into v_customer;
 insert into public.business_orders(workspace_id,customer_id,subtotal,delivery_address,created_by)
 values(p_workspace_id,v_customer,v_product.unit_price*p_quantity,coalesce(p_delivery_address,''),v_user) returning id into v_order;
 insert into public.business_order_items(order_id,workspace_id,product_id,product_name,quantity,unit_price)
 values(v_order,p_workspace_id,v_product.id,v_product.name,p_quantity,v_product.unit_price);
 update public.business_products set stock_quantity=stock_quantity-p_quantity,updated_at=now() where id=v_product.id;
 return v_order;
end;
$$;
revoke all on function public.create_business_order(uuid,text,text,text,text,uuid,integer) from public,anon;
grant execute on function public.create_business_order(uuid,text,text,text,text,uuid,integer) to authenticated;
