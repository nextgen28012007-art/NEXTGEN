-- Remove three duplicate partial unique indexes reported by Supabase Performance Advisor.
-- Keep the *_active_unique index on each table; the definitions were verified identical.
-- No rows or role/permission assignments are changed.

drop index if exists private.business_memberships_one_active_per_user_workspace;
drop index if exists private.user_permission_grants_one_active_permission;
drop index if exists private.user_role_assignments_one_active_role;
