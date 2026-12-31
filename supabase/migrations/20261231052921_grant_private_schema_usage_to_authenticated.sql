-- SECURITY INVOKER public RPC wrappers execute narrowly granted private
-- implementation functions. Grant schema lookup only to authenticated users;
-- keep the private schema out of PostgREST's exposed schema list and do not
-- grant USAGE to anon. Function EXECUTE ACLs remain individually controlled.

grant usage on schema private to authenticated, service_role;
