# NEXTGEN Business backend status

Updated: 2026-12-19

## Implemented in Supabase
- Workspace access helpers check the authenticated user against the workspace owner or an active membership. Membership checks always include the requested workspace, so a Moderator cannot cross into another store.
- Store profile table: `public.business_store_profiles`.
- Product catalogue and inventory table: `public.business_products`.
- Customer records: `public.business_customers`.
- Orders and immutable order-line snapshots: `public.business_orders`, `public.business_order_items`.
- RLS is enabled on all five tables. Read access is workspace-scoped; writes are limited to the owner and active manager/moderator/staff membership.
- `public.create_business_workspace(name, slug)` creates a workspace owned by the authenticated user and its store profile.
- `public.create_business_order(...)` locks the product row, validates tenant and stock, creates/updates the customer, creates the order and line item, and decrements stock atomically.
- SQL verification confirmed all five tables, ten RLS policies and both RPCs exist.

## Not yet complete
- The current `business/business.js` remains browser-local and must be replaced with Supabase-backed workflows before users should rely on Business data.
- Store profile editing, product CRUD, order status transitions, invoice generation and reports still need frontend integration and authorization-aware tests.
- Membership invitation/assignment/revocation UI is not built.
- No authenticated browser workflow or cross-tenant test has been run yet.
- The two SECURITY DEFINER RPCs are intentionally authenticated entry points with auth.uid and workspace checks; they are flagged by the Security Advisor and require independent review before launch.
- No payment processing, public storefront publishing, delivery integration or email notifications are connected.

## Release gate
Do not call NEXTGEN Business production-ready until browser tests prove that one user cannot read or modify another workspace, order creation cannot oversell stock, and membership revocation immediately removes access.
