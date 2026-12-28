-- Prevent client-supplied prices from differing from the Owner-configured plan price.
create or replace function private.validate_payment_request_plan_price()
returns trigger language plpgsql set search_path=''
as $$
declare v_price numeric(12,2); v_currency text; v_active boolean;
begin
  select p.price_amount,p.currency,p.is_active into v_price,v_currency,v_active
  from public.payment_plans p where p.plan_code=new.plan_code;
  if not found or not v_active then raise exception 'Selected plan is unavailable'; end if;
  if v_price is null or v_price<=0 then raise exception 'Plan price has not been configured'; end if;
  if new.amount<>v_price or new.currency<>v_currency then raise exception 'Payment amount or currency does not match the configured plan'; end if;
  return new;
end;
$$;
revoke all on function private.validate_payment_request_plan_price() from public,anon,authenticated;
drop trigger if exists validate_payment_request_plan_price on public.payment_requests;
create trigger validate_payment_request_plan_price before insert on public.payment_requests
for each row execute function private.validate_payment_request_plan_price();
