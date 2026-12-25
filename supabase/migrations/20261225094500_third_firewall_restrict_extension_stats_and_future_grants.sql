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

-- Function EXECUTE is granted to PUBLIC by PostgreSQL's global default.
-- Revoke it globally: a per-schema REVOKE cannot subtract a global default grant.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated;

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

  -- Verify that future postgres-owned public objects do not inherit client grants.
  IF EXISTS (
    SELECT 1
      FROM pg_catalog.pg_default_acl d
      CROSS JOIN LATERAL pg_catalog.aclexplode(d.defaclacl) a
     WHERE d.defaclrole = 'postgres'::regrole
       AND (
         (d.defaclnamespace = 'public'::regnamespace
          AND (
            (d.defaclobjtype = 'r'
             AND a.grantee IN (0, 'anon'::regrole, 'authenticated'::regrole))
            OR
            (d.defaclobjtype = 'S'
             AND a.grantee IN (0, 'anon'::regrole, 'authenticated'::regrole))
            OR
            (d.defaclobjtype = 'f'
             AND a.grantee IN ('anon'::regrole, 'authenticated'::regrole)
             AND a.privilege_type = 'EXECUTE')
          ))
         OR
         (d.defaclnamespace = 0
          AND d.defaclobjtype = 'f'
          AND a.grantee = 0
          AND a.privilege_type = 'EXECUTE')
       )
  ) THEN
    RAISE EXCEPTION 'Third firewall verification failed: postgres default privileges grant client access to future public objects or PUBLIC function execution';
  END IF;
END;
$third_firewall_verify$;

COMMIT;
