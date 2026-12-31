-- NEXTGEN Business: immutable issued invoice records.
-- This migration adds persistent invoice snapshots without changing existing order flows.

create table if not exists private.business_invoice_counters (
  workspace_id uuid primary key references private.business_workspaces(id) on delete cascade,
  next_number bigint not null default 1 check (next_number > 0)
);
revoke all on private.business_invoice_counters from public, anon, authenticated;

create table public.business_invoices (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references private.business_workspaces(id) on delete cascade,
  order_id uuid not null references public.business_orders(id) on delete restrict,
  invoice_number bigint not null check (invoice_number > 0),
  status text not null default 'issued' check (status in ('issued')),
  customer_name text not null check (char_length(customer_name) between 1 and 160),
  customer_phone text not null check (char_length(customer_phone) between 3 and 40),
  customer_email text,
  billing_address text not null default '' check (char_length(billing_address) <= 500),
  currency_code text not null default 'BDT' check (currency_code in ('BDT','USD','INR','EUR')),
  subtotal numeric(12,2) not null check (subtotal >= 0),
  total numeric(12,2) not null check (total >= 0),
  issued_by uuid not null references auth.users(id),
  issued_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (workspace_id, invoice_number),
  unique (order_id),
  unique (id, workspace_id)
);

create index business_invoices_workspace_issued_idx
  on public.business_invoices(workspace_id, issued_at desc, id desc);

create table public.business_invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null,
  workspace_id uuid not null references private.business_workspaces(id) on delete cascade,
  product_name text not null check (char_length(product_name) between 1 and 160),
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  line_total numeric(12,2) generated always as (quantity * unit_price) stored,
  created_at timestamptz not null default now(),
  foreign key (invoice_id, workspace_id)
    references public.business_invoices(id, workspace_id) on delete cascade
);

create index business_invoice_items_invoice_idx
  on public.business_invoice_items(invoice_id);

alter table public.business_invoices enable row level security;
alter table public.business_invoice_items enable row level security;

create policy "Business members read issued invoices"
  on public.business_invoices for select to authenticated
  using ((select private.can_access_business_workspace(workspace_id)));

create policy "Business members read invoice line items"
  on public.business_invoice_items for select to authenticated
  using ((select private.can_access_business_workspace(workspace_id)));

revoke all on public.business_invoices, public.business_invoice_items from anon, authenticated;
grant select on public.business_invoices, public.business_invoice_items to authenticated;

create or replace function public.issue_business_invoice(p_order_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.business_orders%rowtype;
  v_customer public.business_customers%rowtype;
  v_invoice_id uuid;
  v_invoice_number bigint;
  v_currency text;
  v_subtotal numeric(12,2);
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into v_order
  from public.business_orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;

  if not private.can_manage_business_workspace(v_order.workspace_id) then
    raise exception 'Workspace permission denied' using errcode = '42501';
  end if;

  if v_order.status = 'cancelled' then
    raise exception 'Cannot issue an invoice for a cancelled order' using errcode = '22023';
  end if;

  select id into v_invoice_id
  from public.business_invoices
  where order_id = p_order_id;

  if v_invoice_id is not null then
    return v_invoice_id;
  end if;

  select * into v_customer
  from public.business_customers
  where id = v_order.customer_id
    and workspace_id = v_order.workspace_id;

  if not found then
    raise exception 'Order customer record is unavailable' using errcode = 'P0002';
  end if;

  select coalesce(sum(line_total), 0)::numeric(12,2)
    into v_subtotal
  from public.business_order_items
  where order_id = p_order_id
    and workspace_id = v_order.workspace_id;

  if not exists (
    select 1 from public.business_order_items
    where order_id = p_order_id
      and workspace_id = v_order.workspace_id
  ) then
    raise exception 'Cannot issue an invoice without order items' using errcode = '22023';
  end if;

  select coalesce(currency_code, 'BDT') into v_currency
  from public.business_store_profiles
  where workspace_id = v_order.workspace_id;
  v_currency := coalesce(v_currency, 'BDT');

  insert into private.business_invoice_counters(workspace_id, next_number)
  values (v_order.workspace_id, 2)
  on conflict (workspace_id) do update
    set next_number = private.business_invoice_counters.next_number + 1
  returning next_number - 1 into v_invoice_number;

  insert into public.business_invoices (
    workspace_id, order_id, invoice_number,
    customer_name, customer_phone, customer_email, billing_address,
    currency_code, subtotal, total, issued_by
  ) values (
    v_order.workspace_id, p_order_id, v_invoice_number,
    v_customer.full_name, v_customer.phone, v_customer.email,
    coalesce(v_order.delivery_address, v_customer.address, ''),
    v_currency, v_subtotal, v_subtotal, auth.uid()
  ) returning id into v_invoice_id;

  insert into public.business_invoice_items (
    invoice_id, workspace_id, product_name, quantity, unit_price
  )
  select v_invoice_id, v_order.workspace_id, oi.product_name, oi.quantity, oi.unit_price
  from public.business_order_items oi
  where oi.order_id = p_order_id
    and oi.workspace_id = v_order.workspace_id;

  insert into private.audit_logs (
    actor_user_id, action_code, target_type, target_id, metadata
  ) values (
    auth.uid(), 'business.invoice.issued', 'business_invoice', v_invoice_id::text,
    jsonb_build_object(
      'workspace_id', v_order.workspace_id,
      'order_id', p_order_id,
      'invoice_number', v_invoice_number,
      'currency_code', v_currency,
      'total', v_subtotal
    )
  );

  return v_invoice_id;
end;
$$;

revoke all on function public.issue_business_invoice(uuid) from public, anon;
grant execute on function public.issue_business_invoice(uuid) to authenticated;
