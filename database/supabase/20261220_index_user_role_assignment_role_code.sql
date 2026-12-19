create index if not exists ix_private_user_role_assignments_role_code
  on private.user_role_assignments (role_code);