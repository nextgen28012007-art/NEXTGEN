-- Prevent reuse of the same provider transaction reference across all accounts.
-- Normalize case and surrounding whitespace so trivial variations cannot bypass the check.
create unique index if not exists payment_requests_provider_trxid_unique
on public.payment_requests (provider, lower(btrim(customer_reference)))
where customer_reference is not null and btrim(customer_reference) <> '';

comment on index public.payment_requests_provider_trxid_unique is
'One transaction reference may be submitted only once per payment provider, regardless of account or request status.';
