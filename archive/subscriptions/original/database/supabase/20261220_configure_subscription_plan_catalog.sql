alter table public.payment_plans drop constraint if exists payment_plans_billing_interval_check;
alter table public.payment_plans add constraint payment_plans_billing_interval_check
  check (billing_interval = any (array['free','monthly','six_months','yearly']::text[]));
alter table public.payment_plans drop constraint if exists payment_plans_plan_code_check;
alter table public.payment_plans add constraint payment_plans_plan_code_check
  check (plan_code = any (array['free','pro','business','pro_monthly','pro_6_months','pro_yearly','business_monthly','business_6_months','business_yearly']::text[]));

update public.payment_plans set is_active = false where plan_code in ('pro','business');

insert into public.payment_plans (plan_code, display_name, description, price_amount, currency, billing_interval, is_active)
values
('pro_monthly','NEXTGEN Pro · Monthly','Expanded AI access, Vision, advanced Research, AI writing, Code Studio features, and priority processing.',186,'BDT','monthly',true),
('pro_6_months','NEXTGEN Pro · 6 Months','Pro access for six months. Includes AI Chat, Vision, advanced Research, AI writing, Code Studio features, and priority processing.',1004,'BDT','six_months',true),
('pro_yearly','NEXTGEN Pro · Yearly','Pro access for twelve months. Includes AI Chat, Vision, advanced Research, AI writing, Code Studio features, and priority processing.',1786,'BDT','yearly',true),
('business_monthly','NEXTGEN Business · Monthly','Business workspace with Pro features, business dashboard, store and inventory tools, order and customer management, reports, and team workspace.',378,'BDT','monthly',true),
('business_6_months','NEXTGEN Business · 6 Months','Business access for six months. Includes business dashboard, store and inventory tools, order and customer management, reports, and team workspace.',2041,'BDT','six_months',true),
('business_yearly','NEXTGEN Business · Yearly','Business access for twelve months. Includes business dashboard, store and inventory tools, order and customer management, reports, and team workspace.',3629,'BDT','yearly',true)
on conflict (plan_code) do update set
 display_name=excluded.display_name, description=excluded.description, price_amount=excluded.price_amount,
 currency=excluded.currency, billing_interval=excluded.billing_interval, is_active=true;
