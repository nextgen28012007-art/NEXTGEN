-- NEXTGEN AI Chairman Console: private agent registry, tasks, reports and approval records.
-- This migration is intentionally staged on a feature branch; it is not applied to production.

create table if not exists private.ai_agents (
  agent_key text primary key,
  display_name text not null,
  role_title text not null,
  description text not null default '',
  reports_to text references private.ai_agents(agent_key) on delete restrict,
  status text not null default 'planned'
    check (status in ('planned','configured','active','paused','retired')),
  capabilities jsonb not null default '[]'::jsonb
    check (jsonb_typeof(capabilities) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists private.ai_approval_requests (
  id uuid primary key default gen_random_uuid(),
  requested_by_agent text references private.ai_agents(agent_key) on delete set null,
  action_type text not null check (char_length(action_type) between 2 and 80),
  title text not null check (char_length(title) between 3 and 180),
  summary text not null default '' check (char_length(summary) <= 4000),
  risk_level text not null default 'high' check (risk_level in ('medium','high','critical')),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled','expired')),
  requested_at timestamptz not null default now(),
  decided_by uuid references auth.users(id) on delete set null,
  decided_at timestamptz,
  decision_note text check (decision_note is null or char_length(decision_note) <= 2000),
  expires_at timestamptz
);

create table if not exists private.ai_tasks (
  id uuid primary key default gen_random_uuid(),
  agent_key text not null references private.ai_agents(agent_key) on delete restrict,
  created_by uuid not null references auth.users(id) on delete restrict,
  title text not null check (char_length(title) between 3 and 180),
  description text not null default '' check (char_length(description) <= 6000),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'queued' check (status in ('queued','planned','in_progress','blocked','awaiting_approval','completed','cancelled')),
  approval_id uuid references private.ai_approval_requests(id) on delete set null,
  result_summary text check (result_summary is null or char_length(result_summary) <= 6000),
  due_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists private.ai_reports (
  id uuid primary key default gen_random_uuid(),
  agent_key text not null references private.ai_agents(agent_key) on delete restrict,
  report_type text not null default 'daily' check (report_type in ('daily','weekly','project','incident','recommendation')),
  title text not null check (char_length(title) between 3 and 180),
  body text not null check (char_length(body) between 1 and 12000),
  period_start timestamptz,
  period_end timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists private.ai_audit_events (
  id bigint generated always as identity primary key,
  actor_type text not null check (actor_type in ('chairman','agent','system')),
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_agent_key text references private.ai_agents(agent_key) on delete set null,
  event_code text not null check (char_length(event_code) between 2 and 100),
  target_type text,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists ai_tasks_created_at_idx on private.ai_tasks(created_at desc);
create index if not exists ai_tasks_status_idx on private.ai_tasks(status, priority);
create index if not exists ai_approval_pending_idx on private.ai_approval_requests(requested_at desc) where status='pending';
create index if not exists ai_reports_created_at_idx on private.ai_reports(created_at desc);
create index if not exists ai_audit_created_at_idx on private.ai_audit_events(created_at desc);

alter table private.ai_agents enable row level security;
alter table private.ai_approval_requests enable row level security;
alter table private.ai_tasks enable row level security;
alter table private.ai_reports enable row level security;
alter table private.ai_audit_events enable row level security;

drop policy if exists chairman_read_ai_agents on private.ai_agents;
create policy chairman_read_ai_agents on private.ai_agents for select to authenticated using (private.is_active_owner());
drop policy if exists chairman_manage_ai_agents on private.ai_agents;
create policy chairman_manage_ai_agents on private.ai_agents for all to authenticated using (private.is_active_owner()) with check (private.is_active_owner());

drop policy if exists chairman_manage_ai_approvals on private.ai_approval_requests;
create policy chairman_manage_ai_approvals on private.ai_approval_requests for all to authenticated using (private.is_active_owner()) with check (private.is_active_owner());

drop policy if exists chairman_manage_ai_tasks on private.ai_tasks;
create policy chairman_manage_ai_tasks on private.ai_tasks for all to authenticated using (private.is_active_owner()) with check (private.is_active_owner());

drop policy if exists chairman_manage_ai_reports on private.ai_reports;
create policy chairman_manage_ai_reports on private.ai_reports for all to authenticated using (private.is_active_owner()) with check (private.is_active_owner());

drop policy if exists chairman_read_ai_audit on private.ai_audit_events;
create policy chairman_read_ai_audit on private.ai_audit_events for select to authenticated using (private.is_active_owner());
drop policy if exists chairman_insert_ai_audit on private.ai_audit_events;
create policy chairman_insert_ai_audit on private.ai_audit_events for insert to authenticated with check (private.is_active_owner() and actor_type='chairman' and actor_user_id=auth.uid());

grant select, insert, update, delete on private.ai_agents, private.ai_approval_requests, private.ai_tasks, private.ai_reports to authenticated;
grant select, insert on private.ai_audit_events to authenticated;
grant usage, select on sequence private.ai_audit_events_id_seq to authenticated;

insert into private.ai_agents (agent_key, display_name, role_title, description, reports_to, status, capabilities)
values
 ('ceo','AI CEO','Chief Executive Officer','Coordinates company strategy and department leads.',null,'planned','["executive_coordination","recommendations","reporting"]'),
 ('general_manager','AI General Manager','General Manager','Coordinates day-to-day company operations and managers.','ceo','planned','["operations","delegation","reporting"]'),
 ('project_manager','AI Project Manager','Project Manager','Plans projects, milestones, dependencies and delivery.','general_manager','planned','["planning","task_tracking","risk_reporting"]'),
 ('department_manager','AI Department Managers','Department Manager','Coordinates specialist teams within each department.','general_manager','planned','["team_coordination","work_review"]'),
 ('designer','AI Designer','Design Lead','Prepares product UI, UX and brand design work.','department_manager','planned','["ui_design","ux_review","brand_assets"]'),
 ('developer','AI Developer','Engineering Lead','Prepares and reviews implementation work.','department_manager','planned','["engineering","code_review","documentation"]'),
 ('tester','AI Tester','QA Lead','Plans tests and reports verified defects and quality status.','department_manager','planned','["test_planning","qa_review","bug_triage"]'),
 ('marketing','AI Marketing Manager','Marketing Lead','Prepares marketing plans and campaign analysis.','general_manager','planned','["campaign_planning","analytics","content_planning"]'),
 ('support','AI Support Manager','Support Lead','Coordinates customer support and issue triage.','general_manager','planned','["support_triage","knowledge_base","escalation"]'),
 ('hr','AI HR Manager','People Operations Lead','Manages AI role definitions, workload and performance records.','general_manager','planned','["workforce_planning","performance_reporting"]'),
 ('security','AI Security Manager','Security Lead','Reviews security posture and proposes mitigations.','ceo','planned','["security_review","risk_reporting"]'),
 ('finance','AI Finance Manager','Finance Lead','Prepares budget summaries and financial analysis.','ceo','planned','["budget_analysis","financial_reporting"]')
on conflict (agent_key) do update set
 display_name=excluded.display_name,
 role_title=excluded.role_title,
 description=excluded.description,
 reports_to=excluded.reports_to,
 capabilities=excluded.capabilities,
 updated_at=now();

create or replace function public.chairman_ai_console_snapshot()
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  result jsonb;
begin
  if not private.is_active_owner() then
    raise insufficient_privilege using message='Chairman access requires an active Owner role and verified MFA.';
  end if;

  select jsonb_build_object(
    'agents', coalesce((select jsonb_agg(jsonb_build_object(
      'agent_key',a.agent_key,'display_name',a.display_name,'role_title',a.role_title,
      'description',a.description,'reports_to',a.reports_to,'status',a.status,
      'capabilities',a.capabilities
    ) order by case a.agent_key when 'ceo' then 0 when 'general_manager' then 1 else 2 end, a.display_name)
      from private.ai_agents a), '[]'::jsonb),
    'tasks', coalesce((select jsonb_agg(jsonb_build_object(
      'id',t.id,'agent_key',t.agent_key,'agent_name',a.display_name,'title',t.title,
      'description',t.description,'priority',t.priority,'status',t.status,
      'approval_id',t.approval_id,'result_summary',t.result_summary,
      'created_at',t.created_at,'updated_at',t.updated_at
    ) order by t.created_at desc) from (
      select * from private.ai_tasks order by created_at desc limit 30
    ) t join private.ai_agents a on a.agent_key=t.agent_key), '[]'::jsonb),
    'approvals', coalesce((select jsonb_agg(jsonb_build_object(
      'id',p.id,'agent_key',p.requested_by_agent,'agent_name',a.display_name,
      'action_type',p.action_type,'title',p.title,'summary',p.summary,
      'risk_level',p.risk_level,'status',p.status,'requested_at',p.requested_at,
      'decided_at',p.decided_at,'decision_note',p.decision_note
    ) order by p.requested_at desc) from (
      select * from private.ai_approval_requests order by requested_at desc limit 30
    ) p left join private.ai_agents a on a.agent_key=p.requested_by_agent), '[]'::jsonb),
    'reports', coalesce((select jsonb_agg(jsonb_build_object(
      'id',r.id,'agent_key',r.agent_key,'agent_name',a.display_name,
      'report_type',r.report_type,'title',r.title,'body',r.body,'created_at',r.created_at
    ) order by r.created_at desc) from (
      select * from private.ai_reports order by created_at desc limit 15
    ) r join private.ai_agents a on a.agent_key=r.agent_key), '[]'::jsonb),
    'counts', jsonb_build_object(
      'agents', (select count(*) from private.ai_agents),
      'active_agents', (select count(*) from private.ai_agents where status='active'),
      'tasks', (select count(*) from private.ai_tasks),
      'open_tasks', (select count(*) from private.ai_tasks where status in ('queued','planned','in_progress','blocked','awaiting_approval')),
      'pending_approvals', (select count(*) from private.ai_approval_requests where status='pending'),
      'reports', (select count(*) from private.ai_reports)
    )
  ) into result;
  return result;
end;
$$;

create or replace function public.chairman_ai_create_task(
  p_agent_key text, p_title text, p_description text default '', p_priority text default 'normal'
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare new_id uuid;
begin
  if not private.is_active_owner() then
    raise insufficient_privilege using message='Chairman access requires an active Owner role and verified MFA.';
  end if;
  if p_agent_key is null or not exists(select 1 from private.ai_agents where agent_key=p_agent_key) then
    raise check_violation using message='Unknown AI agent.';
  end if;
  if p_title is null or char_length(btrim(p_title)) not between 3 and 180 then
    raise check_violation using message='Task title must contain 3 to 180 characters.';
  end if;
  if p_description is not null and char_length(p_description)>6000 then
    raise check_violation using message='Task description is too long.';
  end if;
  if p_priority not in ('low','normal','high','urgent') then
    raise check_violation using message='Invalid task priority.';
  end if;

  insert into private.ai_tasks(agent_key,created_by,title,description,priority,status)
  values(p_agent_key,auth.uid(),btrim(p_title),coalesce(p_description,''),p_priority,'queued')
  returning id into new_id;

  insert into private.ai_audit_events(actor_type,actor_user_id,event_code,target_type,target_id,details)
  values('chairman',auth.uid(),'ai_task.created','ai_task',new_id::text,
    jsonb_build_object('agent_key',p_agent_key,'priority',p_priority));
  return new_id;
end;
$$;

create or replace function public.chairman_ai_decide_approval(
  p_approval_id uuid, p_decision text, p_note text default null
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare changed integer;
begin
  if not private.is_active_owner() then
    raise insufficient_privilege using message='Chairman access requires an active Owner role and verified MFA.';
  end if;
  if p_decision not in ('approved','rejected') then
    raise check_violation using message='Decision must be approved or rejected.';
  end if;
  if p_note is not null and char_length(p_note)>2000 then
    raise check_violation using message='Decision note is too long.';
  end if;

  update private.ai_approval_requests
  set status=p_decision, decided_by=auth.uid(), decided_at=now(), decision_note=p_note
  where id=p_approval_id and status='pending';
  get diagnostics changed = row_count;
  if changed=1 then
    insert into private.ai_audit_events(actor_type,actor_user_id,event_code,target_type,target_id,details)
    values('chairman',auth.uid(),'ai_approval.'||p_decision,'ai_approval',p_approval_id::text,
      jsonb_build_object('note',p_note));
  end if;
  return changed=1;
end;
$$;

revoke all on function public.chairman_ai_console_snapshot() from public, anon;
revoke all on function public.chairman_ai_create_task(text,text,text,text) from public, anon;
revoke all on function public.chairman_ai_decide_approval(uuid,text,text) from public, anon;
grant execute on function public.chairman_ai_console_snapshot() to authenticated;
grant execute on function public.chairman_ai_create_task(text,text,text,text) to authenticated;
grant execute on function public.chairman_ai_decide_approval(uuid,text,text) to authenticated;


create or replace function public.chairman_ai_set_agent_status(p_agent_key text, p_status text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare changed integer;
begin
  if not private.is_active_owner() then
    raise insufficient_privilege using message='Chairman access requires an active Owner role and verified MFA.';
  end if;
  if p_status not in ('configured','active','paused') then
    raise check_violation using message='Agent status must be configured, active or paused.';
  end if;
  update private.ai_agents set status=p_status, updated_at=now()
  where agent_key=p_agent_key and status <> 'retired';
  get diagnostics changed = row_count;
  if changed=1 then
    insert into private.ai_audit_events(actor_type,actor_user_id,event_code,target_type,target_id,details)
    values('chairman',auth.uid(),'ai_agent.status_changed','ai_agent',p_agent_key,
      jsonb_build_object('status',p_status));
  end if;
  return changed=1;
end;
$$;

-- Service-role-only RPCs used by the private Edge Function runner.
-- They never expose service credentials or grant execution to browser users.
create or replace function public.chairman_ai_claim_task(p_task_id uuid)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare claimed jsonb;
begin
  update private.ai_tasks t
  set status='in_progress', updated_at=now()
  where t.id=p_task_id and t.status='queued'
    and exists(select 1 from private.ai_agents a where a.agent_key=t.agent_key and a.status='active')
  returning jsonb_build_object(
    'id',t.id,'agent_key',t.agent_key,'title',t.title,'description',t.description,
    'priority',t.priority,'created_at',t.created_at,
    'agent_name',(select a.display_name from private.ai_agents a where a.agent_key=t.agent_key),
    'role_title',(select a.role_title from private.ai_agents a where a.agent_key=t.agent_key)
  ) into claimed;
  return claimed;
end;
$$;

create or replace function public.chairman_ai_complete_task(
  p_task_id uuid, p_result_summary text, p_report_title text, p_report_body text
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare agent text; changed integer;
begin
  if p_result_summary is null or char_length(p_result_summary) not between 1 and 6000
     or p_report_title is null or char_length(p_report_title) not between 3 and 180
     or p_report_body is null or char_length(p_report_body) not between 1 and 12000 then
    raise check_violation using message='AI task result is invalid or too long.';
  end if;
  update private.ai_tasks set status='completed',result_summary=p_result_summary,updated_at=now()
  where id=p_task_id and status='in_progress'
  returning agent_key into agent;
  get diagnostics changed = row_count;
  if changed=0 then return false; end if;
  insert into private.ai_reports(agent_key,report_type,title,body)
  values(agent,'project',p_report_title,p_report_body);
  insert into private.ai_audit_events(actor_type,actor_agent_key,event_code,target_type,target_id,details)
  values('agent',agent,'ai_task.completed','ai_task',p_task_id::text,'{}'::jsonb);
  return true;
end;
$$;

create or replace function public.chairman_ai_fail_task(p_task_id uuid, p_safe_reason text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare changed integer;
begin
  update private.ai_tasks set status='blocked',
    result_summary=left(coalesce(p_safe_reason,'AI execution failed.'),1000),updated_at=now()
  where id=p_task_id and status='in_progress';
  get diagnostics changed = row_count;
  return changed=1;
end;
$$;

revoke all on function public.chairman_ai_set_agent_status(text,text) from public, anon;
grant execute on function public.chairman_ai_set_agent_status(text,text) to authenticated;

revoke all on function public.chairman_ai_claim_task(uuid) from public, anon, authenticated;
revoke all on function public.chairman_ai_complete_task(uuid,text,text,text) from public, anon, authenticated;
revoke all on function public.chairman_ai_fail_task(uuid,text) from public, anon, authenticated;
grant execute on function public.chairman_ai_claim_task(uuid) to service_role;
grant execute on function public.chairman_ai_complete_task(uuid,text,text,text) to service_role;
grant execute on function public.chairman_ai_fail_task(uuid,text) to service_role;
