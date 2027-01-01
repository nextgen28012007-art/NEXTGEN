-- Chairman-only AI Organization work history.
-- Rows are accessible only to the service role after the Edge Function verifies
-- the authenticated Chairman session and MFA through owner_admin_snapshot().
create table if not exists public.ai_org_runs (
  id uuid primary key default gen_random_uuid(),
  requested_by uuid not null references auth.users(id) on delete cascade,
  department_code text not null check (department_code in (
    'ceo','project_manager','designer','developer','qa','marketing','support'
  )),
  task_prompt text not null check (char_length(task_prompt) between 1 and 6000),
  result_text text,
  provider text check (provider in ('openai','gemini')),
  model text,
  status text not null default 'queued' check (status in ('queued','completed','failed')),
  error_code text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists ai_org_runs_requested_by_created_at_idx
  on public.ai_org_runs (requested_by, created_at desc);

alter table public.ai_org_runs enable row level security;
alter table public.ai_org_runs force row level security;
revoke all on table public.ai_org_runs from public, anon, authenticated;
grant all on table public.ai_org_runs to service_role;
