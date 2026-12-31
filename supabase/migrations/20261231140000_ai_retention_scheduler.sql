-- Secure five-minute cleanup schedule for expired AI sessions and temporary Education images.
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

create extension if not exists pg_net with schema extensions;

select vault.create_secret(
  encode(gen_random_bytes(32), 'hex'),
  'ai_retention_cron_secret',
  'Private authentication token used only by the scheduled AI retention cleanup.'
);

create or replace function public.ai_retention_authorize(p_secret text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select p_secret is not null and exists (
    select 1
    from vault.decrypted_secrets
    where name = 'ai_retention_cron_secret'
      and decrypted_secret = p_secret
  );
$$;

revoke all on function public.ai_retention_authorize(text) from public, anon, authenticated;
grant execute on function public.ai_retention_authorize(text) to service_role;

select cron.unschedule(jobid)
from cron.job
where jobname = 'ai-retention-cleanup-every-5-min';

select cron.schedule(
  'ai-retention-cleanup-every-5-min',
  '*/5 * * * *',
  $job$
    select net.http_post(
      url := 'https://pmxplsuezcyxcvypvkmt.supabase.co/functions/v1/ai-retention-cleanup-v2',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-ai-retention-secret',
        (select decrypted_secret from vault.decrypted_secrets where name = 'ai_retention_cron_secret')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 10000
    );
  $job$
);
