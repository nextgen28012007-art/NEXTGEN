-- Owner-reviewed manual payment verification and subscription activation.
-- Never treat a customer-supplied TrxID as proof of payment; the Owner must verify it
-- against the provider's official transaction record before approving.

begin;

alter table public.payment_requests
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewer_note text;

grant insert (customer_reference) on public.payment_requests to authenticated;

alter table public.payment_requests
  drop constraint if exists payment_requests_reviewer_note_check;
alter table public.payment_requests
  add constraint payment_requests_reviewer_note_check
  check (reviewer_note is null or char_length(reviewer_note) <= 1000);

create table if not exists public.user_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  plan_code text not null references public.payment_plans(plan_code) on delete restrict,
  payment_request_id uuid not null unique references public.payment_requests(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  currency text not null check (currency in ('BDT','USD')),
  status text not null default 'active' check (status in ('active','expired','cancelled')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_subscriptions_valid_period check (ends_at > starts_at)
);

create index if not exists user_subscriptions_user_period_idx
  on public.user_subscriptions(user_id, starts_at desc);
create unique index if not exists user_subscriptions_one_active_per_user
  on public.user_subscriptions(user_id) where status = 'active';

alter table public.user_subscriptions enable row level security;
revoke all on public.user_subscriptions from anon, authenticated;
grant select on public.user_subscriptions to authenticated;

drop policy if exists user_subscriptions_select_own_or_owner on public.user_subscriptions;
create policy user_subscriptions_select_own_or_owner
  on public.user_subscriptions for select to authenticated
  using ((select auth.uid()) = user_id or (select private.is_active_owner()));

create or replace function private.list_payment_requests(p_limit integer default 100)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare
  v_limit integer := greatest(1, least(coalesce(p_limit, 100), 100));
  v_rows jsonb;
begin
  if auth.uid() is null or not private.is_active_owner() then
    raise exception 'MFA-verified Owner access required' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(row_data order by created_at desc), '[]'::jsonb)
    into v_rows
  from (
    select
      pr.created_at,
      jsonb_build_object(
        'id', pr.id,
        'user_id', pr.user_id,
        'email', au.email,
        'display_name', up.display_name,
        'plan_code', pr.plan_code,
        'plan_name', pp.display_name,
        'amount', pr.amount,
        'currency', pr.currency,
        'provider', pr.provider,
        'status', pr.status,
        'customer_reference', pr.customer_reference,
        'created_at', pr.created_at,
        'reviewed_at', pr.reviewed_at,
        'reviewer_note', pr.reviewer_note
      ) as row_data
    from public.payment_requests pr
    join auth.users au on au.id = pr.user_id
    left join public.user_profiles up on up.id = pr.user_id
    join public.payment_plans pp on pp.plan_code = pr.plan_code
    order by pr.created_at desc
    limit v_limit
  ) q;

  return v_rows;
end;
$function$;

create or replace function private.review_payment_request(
  target_request_id uuid,
  decision text,
  review_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_request public.payment_requests%rowtype;
  v_plan public.payment_plans%rowtype;
  v_now timestamptz := now();
  v_ends_at timestamptz;
  v_duration interval;
  v_existing public.user_subscriptions%rowtype;
  v_subscription_id uuid;
begin
  if auth.uid() is null or not private.is_active_owner() then
    raise exception 'MFA-verified Owner access required' using errcode = '42501';
  end if;

  if decision is null or decision not in ('approve','reject') then
    raise exception 'Decision must be approve or reject' using errcode = '22023';
  end if;

  if review_note is not null and char_length(review_note) > 1000 then
    raise exception 'Review note must be 1,000 characters or fewer' using errcode = '22023';
  end if;

  select * into v_request
  from public.payment_requests
  where id = target_request_id
  for update;

  if not found then
    raise exception 'Payment request not found' using errcode = 'P0002';
  end if;

  if v_request.status not in ('created','pending','under_review') then
    raise exception 'This payment request has already been reviewed' using errcode = '55000';
  end if;

  if decision = 'approve' then
    if v_request.customer_reference is null or char_length(btrim(v_request.customer_reference)) < 4 then
      raise exception 'A valid customer transaction reference is required' using errcode = '22023';
    end if;

    select * into v_plan
    from public.payment_plans
    where plan_code = v_request.plan_code and is_active = true;

    if not found or v_plan.price_amount is null
      or v_plan.price_amount <> v_request.amount
      or v_plan.currency <> v_request.currency then
      raise exception 'The submitted payment does not match an active plan price' using errcode = '22023';
    end if;

    v_duration := case v_plan.billing_interval
      when 'monthly' then interval '1 month'
      when 'six_months' then interval '6 months'
      when 'yearly' then interval '1 year'
      else null
    end;

    if v_duration is null then
      raise exception 'The selected plan does not have a supported paid billing interval' using errcode = '22023';
    end if;

    -- Serialize approvals for this user to prevent overlapping active subscriptions.
    perform 1 from auth.users where id = v_request.user_id for update;
    select * into v_existing
    from public.user_subscriptions
    where user_id = v_request.user_id and status = 'active'
    for update;

    if found and v_existing.plan_code = v_request.plan_code and v_existing.ends_at > v_now then
      -- Same-plan renewal preserves the remaining paid time.
      update public.user_subscriptions
         set payment_request_id = v_request.id,
             amount = v_request.amount,
             currency = v_request.currency,
             ends_at = v_existing.ends_at + v_duration,
             updated_at = v_now
       where id = v_existing.id
       returning id into v_subscription_id;
    else
      update public.user_subscriptions
         set status = 'expired', updated_at = v_now
       where user_id = v_request.user_id and status = 'active';

      v_ends_at := v_now + v_duration;
      insert into public.user_subscriptions(
        user_id, plan_code, payment_request_id, amount, currency, status, starts_at, ends_at
      ) values (
        v_request.user_id, v_request.plan_code, v_request.id,
        v_request.amount, v_request.currency, 'active', v_now, v_ends_at
      ) returning id into v_subscription_id;
    end if;

    update public.payment_requests
       set status = 'paid',
           reviewed_by = auth.uid(),
           reviewed_at = v_now,
           reviewer_note = nullif(btrim(review_note), '')
     where id = v_request.id;
  else
    update public.payment_requests
       set status = 'failed',
           reviewed_by = auth.uid(),
           reviewed_at = v_now,
           reviewer_note = nullif(btrim(review_note), '')
     where id = v_request.id;
  end if;

  insert into private.audit_logs(actor_user_id, action_code, target_type, target_id, metadata)
  values (
    auth.uid(),
    case when decision = 'approve' then 'payment.request.approved' else 'payment.request.rejected' end,
    'payment_request',
    v_request.id::text,
    jsonb_build_object(
      'user_id', v_request.user_id,
      'plan_code', v_request.plan_code,
      'amount', v_request.amount,
      'currency', v_request.currency,
      'subscription_id', v_subscription_id
    )
  );

  return jsonb_build_object(
    'id', v_request.id,
    'status', case when decision = 'approve' then 'paid' else 'failed' end,
    'subscription_id', v_subscription_id
  );
end;
$function$;

revoke all on function private.list_payment_requests(integer) from public, anon;
revoke all on function private.review_payment_request(uuid,text,text) from public, anon;
grant execute on function private.list_payment_requests(integer) to authenticated;
grant execute on function private.review_payment_request(uuid,text,text) to authenticated;

create or replace function public.list_payment_requests(p_limit integer default 100)
returns jsonb
language sql
stable
security invoker
set search_path to ''
as $function$
  select private.list_payment_requests(p_limit);
$function$;

create or replace function public.review_payment_request(
  target_request_id uuid,
  decision text,
  review_note text default null
)
returns jsonb
language sql
security invoker
set search_path to ''
as $function$
  select private.review_payment_request(target_request_id, decision, review_note);
$function$;

revoke all on function public.list_payment_requests(integer) from public, anon;
revoke all on function public.review_payment_request(uuid,text,text) from public, anon;
grant execute on function public.list_payment_requests(integer) to authenticated;
grant execute on function public.review_payment_request(uuid,text,text) to authenticated;

commit;
