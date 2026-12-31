> **HISTORICAL TEST EVIDENCE (2026-12-19).** These rollback-isolated SQL checks and syntax results are evidence for that test date only. They do not certify the current branch, current schema, real browser flows or production readiness. Re-run current approved tests before release; see [Final Integration Matrix](FINAL_INTEGRATION_MATRIX.md).

# NEXTGEN Business test report

Test date: 2026-12-19

## Implemented and verified
- Replaced the Business browser-local data workflow with a Supabase-backed UI in `business/business.js`; it uses the public project URL and publishable key from `admin/config.js`, never a service-role key.
- Added authenticated workspace loading/selection and workspace creation through `list_my_business_workspaces()` and `create_business_workspace()`.
- Connected store profile upsert, product create/edit/delete, customer edit/delete, order creation, order listing, service profile upsert, invoice print generation and operational reports to Supabase.
- Order creation calls the database RPC only. Direct authenticated INSERT/UPDATE/DELETE on `business_orders` and `business_order_items` remain revoked; clients can read them only.
- Added `business_service_profiles` with workspace-scoped RLS policies.
- Added `update_business_order_status(uuid,text)`. It validates allowed transitions, locks the order row, records an audit event, and restores stock atomically only when an order is cancelled before shipment.
- Added owner-controlled workspace member management: list active members, grant/update/revoke access by confirmed NEXTGEN account email, and restrict workspace roles to manager/moderator/staff/viewer. Active memberships have a unique workspace/user index. Revocation is enforced immediately by the workspace access helper.
- Updated Auth return routing so a Business sign-in/signup initiated from `business/index.html` returns to Business.
- JavaScript syntax compilation passed after the frontend changes.

## SQL transaction tests (all test data rolled back)
- Under the authenticated PostgreSQL role with the Owner UID claim, created a temporary workspace and product (initial stock 5).
- Called the order RPC for quantity 2: the order was pending and stock changed from 5 to 3.
- Cancelled the pending order through the new status RPC: status became cancelled and stock returned from 3 to 5.
- Switched the JWT subject to a different user UUID: the second user saw 0 product rows in the first user's workspace.
- Created a temporary service profile successfully.
- Tested the transition sequence pending → confirmed → processing → shipped. Attempting shipped → cancelled was rejected; the order remained shipped and stock remained 3.
- All test transactions ended with ROLLBACK. A follow-up query confirmed there are 0 persistent Business workspaces, so no fake business records were left in the live database.
- Verified the service profile table exists with two RLS policies and the order-status RPC exists.

## Not yet verified / remaining
- No real browser session has been exercised on the GitHub-hosted page. The UI code and SQL behavior are verified separately, not as a full browser end-to-end workflow.
- No second registered account or actual Moderator membership exists, so real multi-account membership/revocation and member invitation UI tests remain outstanding. The rollback SQL test did verify cross-user row invisibility.
- Member management functions were privilege-checked (anon denied, authenticated allowed). Rollback SQL tests confirmed a non-owner cannot grant/revoke members and a user without workspace management access cannot list members. Actual grant/revoke with a second confirmed account remains untested.
- Concurrent order requests / stock contention have not been load-tested.
- Product deletion can be blocked by foreign-key order history, by design.
- Invoice output is generated in the browser for printing; invoice records/PDF storage are not persisted.
- Workspace member management UI (existing confirmed accounts only; no email invitation delivery), public storefront publishing, online payment processing, delivery integrations, notification/email workflows and verified accounting exports are not implemented.
- Auth email delivery, password recovery and browser redirect allow-list still need real-browser checks.
- Supabase Security Advisor currently reports 7 informational private-schema RLS-without-policy notices (private tables are intentionally not client-accessible), 9 warnings for authenticated SECURITY DEFINER functions (including the guarded Business RPCs), and 1 warning that leaked-password protection is disabled. These are not cleared.

## Current conclusion
The Business core is now connected to Supabase and its key SQL transaction paths passed rollback-isolated tests. It is **not yet 100% complete or production-ready** until browser end-to-end, real multi-user/Moderator, concurrency, security review and the remaining integrations are completed.
