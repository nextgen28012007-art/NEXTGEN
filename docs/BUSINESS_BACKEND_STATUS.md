> **DATED BUSINESS STATUS SNAPSHOT (2026-12-19).** This records implementation and test evidence from that date, not a live current certification. Reconcile with current code, live Supabase schema, current Business workflow contract and [Final Integration Matrix](FINAL_INTEGRATION_MATRIX.md) before using it as a build or release status. Workspace-scoped Business membership is not platform Admin/Moderator UI.

# NEXTGEN Business backend status

Updated: 2026-12-19

## Implemented
- Workspace access helpers check the authenticated owner or an active membership in the exact workspace. Moderator access remains workspace-scoped.
- Tables: `business_store_profiles`, `business_products`, `business_customers`, `business_orders`, `business_order_items`, and `business_service_profiles`.
- All Business data tables have RLS policies. Read access is workspace-scoped; management writes require owner or active manager/moderator/staff membership.
- RPCs: `create_business_workspace`, `list_my_business_workspaces`, `create_business_order`, `update_business_order_status`, `list_business_workspace_members`, and `manage_business_workspace_member`.
- Order creation locks the product row, checks available stock, creates/updates customer data and stores order/item snapshots while decrementing stock in one transaction.
- Order status changes enforce a fixed transition graph. Cancellation is allowed only before shipment and restores stock within the transaction; audit log records the change.
- Direct authenticated writes to orders and order items are revoked so clients cannot bypass the stock-safe RPC.
- Business frontend is connected to Supabase for workspace create/select, store profile, product CRUD, customer edit/delete, order create/list/status, service profile, workspace team access management, printable invoice and reports.
- Workspace owners can grant/update/revoke access for already-confirmed NEXTGEN accounts by email. This does not send email invitations. Manager/moderator/staff roles can manage business data only within their own workspace; viewer is read-only.

## Verification
- JavaScript syntax compilation passed.
- Rollback-isolated SQL tests confirmed order quantity 2 reduced stock 5 → 3, cancellation restored 3 → 5, cross-user workspace product visibility returned zero rows, service profile insert succeeded, and shipped → cancelled was rejected.
- Test transactions were rolled back; no persistent Business test workspace/data remains.
- Full test evidence: `docs/BUSINESS_TEST_REPORT.md`.

## Remaining before production
- Real browser sign-in and complete UI end-to-end test.
- Real second-account and Moderator membership tests, including membership revocation. SQL tests confirm non-owners cannot manage members and unauthorized users cannot list them, but a second confirmed account is not yet available to test actual grant/revoke end to end.
- Concurrency/load tests for competing orders and stock.
- Workspace member invite/role management UI.
- Public storefront, payment gateway, delivery integration, notification/email automation and persistent invoice/PDF storage.
- Independent review of guarded SECURITY DEFINER RPCs and remaining Security Advisor warnings.
- Enable leaked-password protection in Supabase Auth settings.

## Release gate
Do not call NEXTGEN Business production-ready until browser tests, second-account/Moderator isolation, stock concurrency and security review pass.
