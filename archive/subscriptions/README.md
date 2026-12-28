# Subscription Management Archive

Preserved from NEXTGEN main as of 2026-12-28. Each file below is an unchanged blob copied from its original path.

## Inventory

- `original/account/subscription.html` (source: `account/subscription.html`)
- `original/account/subscription.js` (source: `account/subscription.js`)
- `original/admin/payment-requests.html` (source: `admin/payment-requests.html`)
- `original/admin/payment-requests.js` (source: `admin/payment-requests.js`)
- `original/database/supabase/20261219_nextgen_ai_chat_and_payment_foundation.sql` (source: `database/supabase/20261219_nextgen_ai_chat_and_payment_foundation.sql`)
- `original/database/supabase/20261219_payment_request_price_guard.sql` (source: `database/supabase/20261219_payment_request_price_guard.sql`)
- `original/database/supabase/20261220_configure_subscription_plan_catalog.sql` (source: `database/supabase/20261220_configure_subscription_plan_catalog.sql`)
- `original/database/supabase/20261220_prevent_duplicate_payment_transaction_ids.sql` (source: `database/supabase/20261220_prevent_duplicate_payment_transaction_ids.sql`)
- `original/database/supabase/20261225_subscription_payment_rpc_and_rocket.sql` (source: `database/supabase/20261225_subscription_payment_rpc_and_rocket.sql`)
- `original/payments/checkout.html` (source: `payments/checkout.html`)
- `original/payments/checkout.js` (source: `payments/checkout.js`)
- `original/payments/index.html` (source: `payments/index.html`)
- `original/payments/instructions.html` (source: `payments/instructions.html`)
- `original/payments/instructions.js` (source: `payments/instructions.js`)
- `original/payments/payments.js` (source: `payments/payments.js`)
- `original/supabase/migrations/20261225045409_add_payment_request_rate_guard.sql` (source: `supabase/migrations/20261225045409_add_payment_request_rate_guard.sql`)

This archive includes account subscription UI and logic, admin payment-request review, payment landing/checkout/instructions pages and scripts, and related Supabase SQL foundation, catalog, validation, duplicate-transaction, payment RPC/Rocket, and rate-guard migrations.

## Restoration safeguards

- Archive only: nothing here is active or deployed.
- No original source file, main-branch file, production site, or live database has been changed by this archive operation.
- Do not blindly execute archived SQL. Check live schema, migration history, data, RLS, RPC dependencies, and provider configuration first.
- Preserve existing payment/transaction records. Data deletion requires a separate explicit decision.
- To restore, selectively reintroduce the required files, reconnect current routes/navigation and backend dependencies, then run tests before a separately approved merge and deployment.
