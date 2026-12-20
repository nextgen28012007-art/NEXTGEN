-- Cover the two remaining foreign keys reported by Supabase's database linter.
-- These indexes are safe additive changes and do not alter row-level access.
create index if not exists ix_payment_requests_reviewed_by
  on public.payment_requests (reviewed_by)
  where reviewed_by is not null;

create index if not exists ix_user_subscriptions_plan_code
  on public.user_subscriptions (plan_code);

comment on index public.ix_payment_requests_reviewed_by is
  'Supports lookups and referential actions for payment request reviewers.';

comment on index public.ix_user_subscriptions_plan_code is
  'Supports joins and referential actions for subscription plan references.';
