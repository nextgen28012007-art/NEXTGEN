# NEXTGEN Business test report

Test date: 2026-12-19

## Tests run
- Confirmed all five Business tables exist: store profiles, products, customers, orders and order items.
- Confirmed RLS is enabled on all five tables.
- Confirmed ten workspace-scoped RLS policies exist.
- Confirmed the three Business RPCs exist: create workspace, list caller's workspaces, create order.
- Confirmed Business RPCs are executable by authenticated users and not executable by anon.
- Confirmed each RPC has an empty search_path.
- Ran a database session as the authenticated PostgreSQL role with the Owner UID claim and called list_my_business_workspaces; it returned no rows, as expected because no Business workspace/test data exists.
- Confirmed authenticated direct table privileges for orders and order items are now SELECT only. This prevents REST writes bypassing the stock-aware order RPC.
- Confirmed Edge Functions list is empty.
- Inspected `business/business.js`: the entire Business UI still reads/writes `localStorage` under `nextgen_business_local_v1`; it does not call Supabase. The UI is therefore still a local demo and is not connected to the new backend.

## Fix applied during testing
- Revoked direct INSERT/UPDATE/DELETE on `business_orders` and `business_order_items` from authenticated clients. Order creation must go through the transactional RPC so product row locking, stock checks and decrement cannot be bypassed.
- SQL verification confirmed only SELECT remains for authenticated users on those two tables.

## Not tested / blocked
- No test workspace, product, customer or order was created to avoid inserting fake business data into the real project.
- No browser session or end-to-end login was available in this test run.
- No second user account was available to test cross-tenant isolation and Moderator restrictions.
- Order RPC transaction was not run against real test data, so stock contention/rollback is not yet proven.
- Auth email delivery, password reset, MFA, User Panel forms and Admin Panel browser flows were not exercised.
- No Edge Functions are deployed.
- Security Advisor still reports the seven informational private-table RLS notices, six authenticated SECURITY DEFINER function warnings (including three Business RPCs), and leaked-password protection disabled. These require review/settings changes before production.
- The SQL owner-list check only confirmed the RPC executes for an Owner session; with no workspace rows it did not test workspace data visibility.

## Current conclusion
Database foundation and privilege hardening are present. Business UI integration and real authenticated multi-user testing are still outstanding. Do not describe Business or the overall platform as production-ready.
