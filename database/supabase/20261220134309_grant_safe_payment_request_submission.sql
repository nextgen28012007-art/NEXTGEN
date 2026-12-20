-- Allow signed-in users to submit only the permitted payment request fields.
-- user_id/status/provider_reference are supplied by database defaults/guards.
grant insert (plan_code, amount, currency, provider, customer_reference)
on public.payment_requests to authenticated;
