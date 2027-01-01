-- Local-only integration checks for the Chairman AI management migration.
-- Runs against the disposable Supabase database created by GitHub Actions.

DO $chairman_ai_ci$
DECLARE
  agent_count integer;
BEGIN
  IF to_regclass('private.ai_agents') IS NULL
     OR to_regclass('private.ai_tasks') IS NULL
     OR to_regclass('private.ai_approval_requests') IS NULL
     OR to_regclass('private.ai_reports') IS NULL
     OR to_regclass('private.ai_audit_events') IS NULL THEN
    RAISE EXCEPTION 'Chairman AI tables are missing';
  END IF;

  IF EXISTS (
    SELECT 1
      FROM unnest(ARRAY[
        'private.ai_agents',
        'private.ai_tasks',
        'private.ai_approval_requests',
        'private.ai_reports',
        'private.ai_audit_events'
      ]) AS t(table_name)
     WHERE NOT (
       SELECT c.relrowsecurity
         FROM pg_class c
        WHERE c.oid = to_regclass(t.table_name)
     )
  ) THEN
    RAISE EXCEPTION 'RLS is not enabled on every Chairman AI table';
  END IF;

  SELECT count(*) INTO agent_count FROM private.ai_agents;
  IF agent_count <> 12 THEN
    RAISE EXCEPTION 'Expected 12 seeded AI roles, found %', agent_count;
  END IF;

  IF has_function_privilege('anon', 'public.chairman_ai_console_snapshot()', 'EXECUTE')
     OR has_function_privilege('anon', 'public.chairman_ai_create_task(text,text,text,text)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.chairman_ai_decide_approval(uuid,text,text)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.chairman_ai_set_agent_status(text,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Anonymous users have a Chairman AI RPC permission';
  END IF;

  IF NOT has_function_privilege('authenticated', 'public.chairman_ai_console_snapshot()', 'EXECUTE')
     OR NOT has_function_privilege('authenticated', 'public.chairman_ai_create_task(text,text,text,text)', 'EXECUTE')
     OR NOT has_function_privilege('authenticated', 'public.chairman_ai_decide_approval(uuid,text,text)', 'EXECUTE')
     OR NOT has_function_privilege('authenticated', 'public.chairman_ai_set_agent_status(text,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Authenticated Chairman RPC grants are incomplete';
  END IF;

  IF has_function_privilege('authenticated', 'public.chairman_ai_claim_task(uuid)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.chairman_ai_complete_task(uuid,text,text,text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.chairman_ai_fail_task(uuid,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'A service-only task runner RPC is exposed to authenticated users';
  END IF;

  IF NOT has_function_privilege('service_role', 'public.chairman_ai_claim_task(uuid)', 'EXECUTE')
     OR NOT has_function_privilege('service_role', 'public.chairman_ai_complete_task(uuid,text,text,text)', 'EXECUTE')
     OR NOT has_function_privilege('service_role', 'public.chairman_ai_fail_task(uuid,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Service-role task runner grants are incomplete';
  END IF;

  RAISE NOTICE 'Chairman AI local integration checks passed: tables, RLS, 12 roles and RPC grants.';
END
$chairman_ai_ci$;
