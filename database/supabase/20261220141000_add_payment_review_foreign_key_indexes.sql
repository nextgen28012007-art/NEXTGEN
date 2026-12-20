-- Add complete indexes for the two uncovered public foreign keys.
-- These are additive and do not alter permissions, RLS, or existing data.
create index if not exists ix_payment_requests_reviewed_by
  on public.payment_requests (reviewed_by);

create index if not exists ix_user_subscriptions_plan_code
  on public.user_subscriptions (plan_code);

comment on index public.ix_payment_requests_reviewed_by is
  'Supports reviewer foreign-key lookups and referential actions.';

comment on index public.ix_user_subscriptions_plan_code is
  'Supports subscription plan foreign-key lookups and referential actions.';
