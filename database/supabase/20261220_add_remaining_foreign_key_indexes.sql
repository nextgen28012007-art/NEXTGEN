-- Cover the remaining foreign-key columns whose only existing indexes were partial.
create index if not exists ix_private_user_role_assignments_user_id
  on private.user_role_assignments (user_id);
create index if not exists ix_private_user_permission_grants_user_id
  on private.user_permission_grants (user_id);
create index if not exists ix_private_business_memberships_workspace_id
  on private.business_memberships (workspace_id);