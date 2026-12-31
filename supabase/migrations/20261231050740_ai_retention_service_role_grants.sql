-- Allow server-side AI endpoints and the retention worker to inspect owned attachment metadata.
-- RLS remains enabled; service_role access is used only from trusted Edge Functions.
grant select, insert, update, delete on public.ai_attachments to service_role;
