-- Add Rocket as a supported payment provider and provide a narrow, validated
-- RPC for customer TrxID submissions. The browser cannot write review-only columns.
begin;
alter table public.payment_requests drop constraint if exists payment_requests_provider_check;
alter table public.payment_requests add constraint payment_requests_provider_check
  check (provider in ('bkash','nagad','rocket','manual'));

create or replace function public.submit_subscription_payment(
  p_plan_code text,
  p_provider text,
  p_customer_reference text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_plan public.payment_plans%rowtype;
  v_request_id uuid;
  v_reference text := btrim(coalesce(p_customer_reference,''));
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_provider not in ('bkash','nagad','rocket') then raise exception 'Unsupported payment provider'; end if;
  if char_length(v_reference) < 4 or char_length(v_reference) > 120 then
    raise exception 'Enter a valid transaction ID';
  end if;
  select * into v_plan from public.payment_plans
   where plan_code=p_plan_code and is_active=true;
  if not found or v_plan.price_amount is null or v_plan.price_amount <= 0 then
    raise exception 'Selected plan is unavailable';
  end if;
  insert into public.payment_requests
    (user_id,plan_code,amount,currency,provider,status,customer_reference)
  values
    (v_user_id,v_plan.plan_code,v_plan.price_amount,v_plan.currency,p_provider,'pending',v_reference)
  returning id into v_request_id;
  return v_request_id;
end;
$$;
revoke all on function public.submit_subscription_payment(text,text,text) from public,anon;
grant execute on function public.submit_subscription_payment(text,text,text) to authenticated;
commit;
