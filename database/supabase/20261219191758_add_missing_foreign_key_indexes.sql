-- Add indexes for foreign-key columns that lacked a covering index.
-- These indexes improve joins and parent-row update/delete checks as data grows.
-- No rows, policies, grants, or role assignments are changed.

create index if not exists ix_private_business_memberships_granted_by
  on private.business_memberships (granted_by);
create index if not exists ix_private_business_memberships_user_id
  on private.business_memberships (user_id);
create index if not exists ix_private_business_workspaces_owner_user_id
  on private.business_workspaces (owner_user_id);
create index if not exists ix_private_user_permission_grants_granted_by
  on private.user_permission_grants (granted_by);
create index if not exists ix_private_user_permission_grants_permission_code
  on private.user_permission_grants (permission_code);
create index if not exists ix_private_user_role_assignments_granted_by
  on private.user_role_assignments (granted_by);

create index if not exists ix_account_activity_user_id
  on public.account_activity (user_id);
create index if not exists ix_ai_messages_conversation_id_user_id
  on public.ai_messages (conversation_id, user_id);
create index if not exists ix_ai_messages_user_id
  on public.ai_messages (user_id);
create index if not exists ix_business_order_items_product_id
  on public.business_order_items (product_id);
create index if not exists ix_business_order_items_workspace_id
  on public.business_order_items (workspace_id);
create index if not exists ix_business_orders_created_by
  on public.business_orders (created_by);
create index if not exists ix_business_orders_customer_id
  on public.business_orders (customer_id);
create index if not exists ix_community_comments_user_id
  on public.community_comments (user_id);
create index if not exists ix_community_posts_user_id
  on public.community_posts (user_id);
create index if not exists ix_community_reactions_user_id
  on public.community_reactions (user_id);
create index if not exists ix_community_reports_reporter_id
  on public.community_reports (reporter_id);
create index if not exists ix_community_reports_reviewed_by
  on public.community_reports (reviewed_by);
create index if not exists ix_payment_requests_plan_code
  on public.payment_requests (plan_code);
