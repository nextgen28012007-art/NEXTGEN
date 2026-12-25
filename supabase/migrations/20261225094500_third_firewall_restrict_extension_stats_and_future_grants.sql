-- Third firewall: database privilege isolation.
-- This migration is intentionally additive and does not change existing application-table grants.
-- It removes client access to PostgreSQL statement-statistics internals and keeps
-- future objects created by the postgres migration role private by default.

BEGIN;

-- These views can reveal SQL text and operational metadata. They are not used by
-- the NEXTGEN browser application and must remain operator-only.
REVOKE ALL PRIVILEGES
  ON TABLE extensions.pg_stat_statements,
            extensions.pg_stat_statements_info
  FROM PUBLIC, anon, authenticated;

-- The underlying set-returning functions must not remain directly callable
-- through any SQL path available to client roles.
REVOKE EXECUTE
  ON FUNCTION extensions.pg_stat_statements(boolean)
  FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE
  ON FUNCTION extensions.pg_stat_statements_info()
  FROM PUBLIC, anon, authenticated;

-- Preserve least-privilege defaults for future application objects created by
-- the postgres migration role. New tables/RPCs must receive explicit grants
-- and RLS policies as part of their own reviewed migrations.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;

-- Fail the migration rather than silently leaving the audited surfaces open.
DO $third_firewall_verify$
BEGIN
  IF has_table_privilege('anon', 'extensions.pg_stat_statements', 'SELECT')
     OR has_table_privilege('authenticated', 'extensions.pg_stat_statements', 'SELECT')
     OR has_table_privilege('anon', 'extensions.pg_stat_statements_info', 'SELECT')
     OR has_table_privilege('authenticated', 'extensions.pg_stat_statements_info', 'SELECT') THEN
    RAISE EXCEPTION 'Third firewall verification failed: client SELECT remains on extension statistics views';
  END IF;

  IF has_function_privilege('anon', 'extensions.pg_stat_statements(boolean)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'extensions.pg_stat_statements(boolean)', 'EXECUTE')
     OR has_function_privilege('anon', 'extensions.pg_stat_statements_info()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'extensions.pg_stat_statements_info()', 'EXECUTE') THEN
    RAISE EXCEPTION 'Third firewall verification failed: client EXECUTE remains on extension statistics functions';
  END IF;
END;
$third_firewall_verify$;

COMMIT;
