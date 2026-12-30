-- Education track taxonomy and private user-created timed practice assessments.
-- Development branch only. Education AI generation is deployed separately as an Edge Function.
begin;

alter table public.education_classes
 add column if not exists track text not null default 'general'
  check(track in ('general','school','college','polytechnic','university','skills','courses')),
 add column if not exists level text not null default '',
 add column if not exists program text not null default '',
 add column if not exists course_code text not null default '';

create table if not exists public.education_practice_tests(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 title text not null check(char_length(btrim(title)) between 3 and 120),
 track text not null check(track in ('school','college','polytechnic','university','skills','courses')),
 subject text not null check(char_length(btrim(subject)) between 2 and 100),
 duration_minutes integer not null default 30 check(duration_minutes between 1 and 240),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists education_practice_tests_user_idx
 on public.education_practice_tests(user_id,updated_at desc);

create table if not exists public.education_practice_questions(
 id uuid primary key default gen_random_uuid(),
 test_id uuid not null references public.education_practice_tests(id) on delete cascade,
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 prompt text not null check(char_length(btrim(prompt)) between 5 and 1500),
 options jsonb not null check(
  case when jsonb_typeof(options)='array'
   then jsonb_array_length(options) between 2 and 6 else false end
 ),
 position integer not null default 0 check(position between 0 and 500),
 created_at timestamptz not null default now(),
 unique(test_id,position)
);
create index if not exists education_practice_questions_test_idx
 on public.education_practice_questions(test_id,position);

-- Correct answers are isolated in a table with no client grants or policies.
create table if not exists public.education_practice_answer_keys(
 question_id uuid primary key references public.education_practice_questions(id) on delete cascade,
 test_id uuid not null references public.education_practice_tests(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 correct_option integer not null check(correct_option between 0 and 5)
);

create table if not exists public.education_practice_attempts(
 id uuid primary key default gen_random_uuid(),
 test_id uuid not null references public.education_practice_tests(id) on delete cascade,
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 score integer check(score is null or score>=0),
 question_count integer not null check(question_count>0),
 status text not null default 'in_progress' check(status in ('in_progress','submitted','expired')),
 started_at timestamptz not null default now(),
 expires_at timestamptz not null,
 submitted_at timestamptz
);
create index if not exists education_practice_attempts_user_idx
 on public.education_practice_attempts(user_id,submitted_at desc nulls last);
create unique index if not exists education_practice_one_active_attempt_idx
 on public.education_practice_attempts(test_id,user_id) where status='in_progress';

alter table public.education_practice_tests enable row level security;
alter table public.education_practice_questions enable row level security;
alter table public.education_practice_answer_keys enable row level security;
alter table public.education_practice_attempts enable row level security;
create policy user_mfa_aal2_guard on public.education_practice_tests
  as restrictive for all to authenticated
  using ((select private.user_mfa_access_allowed()))
  with check ((select private.user_mfa_access_allowed()));
create policy user_mfa_aal2_guard on public.education_practice_questions
  as restrictive for all to authenticated
  using ((select private.user_mfa_access_allowed()))
  with check ((select private.user_mfa_access_allowed()));
create policy user_mfa_aal2_guard on public.education_practice_answer_keys
  as restrictive for all to authenticated
  using ((select private.user_mfa_access_allowed()))
  with check ((select private.user_mfa_access_allowed()));
create policy user_mfa_aal2_guard on public.education_practice_attempts
  as restrictive for all to authenticated
  using ((select private.user_mfa_access_allowed()))
  with check ((select private.user_mfa_access_allowed()));
revoke all on public.education_practice_tests,public.education_practice_questions,
 public.education_practice_answer_keys,public.education_practice_attempts from anon,authenticated;
grant select,insert,update,delete on public.education_practice_tests to authenticated;
grant select on public.education_practice_questions,public.education_practice_attempts to authenticated;

drop policy if exists education_practice_tests_owner on public.education_practice_tests;
create policy education_practice_tests_owner on public.education_practice_tests for all to authenticated
 using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
drop policy if exists education_practice_questions_owner_read on public.education_practice_questions;
create policy education_practice_questions_owner_read on public.education_practice_questions for select to authenticated
 using(user_id=(select auth.uid()) and exists(
  select 1 from public.education_practice_tests t
  where t.id=test_id and t.user_id=(select auth.uid())
 ));
drop policy if exists education_practice_attempts_owner_read on public.education_practice_attempts;
create policy education_practice_attempts_owner_read on public.education_practice_attempts for select to authenticated
 using(user_id=(select auth.uid()));
-- No direct access is granted to education_practice_answer_keys.

create or replace function public.save_education_practice_question(
 p_test_id uuid,p_prompt text,p_options jsonb,p_correct_option integer,p_position integer
) returns uuid language plpgsql security definer set search_path=''
as $$
declare v_id uuid;
begin
  perform private.require_aal2_if_enrolled();
 if auth.uid() is null or not exists(
  select 1 from public.education_practice_tests where id=p_test_id and user_id=auth.uid()
 ) then raise exception 'Practice test not found'; end if;
 if exists(select 1 from public.education_practice_attempts where test_id=p_test_id and user_id=auth.uid() and status='in_progress') then
  raise exception 'A test cannot be edited while an attempt is in progress';
 end if;
 if char_length(btrim(coalesce(p_prompt,''))) not between 5 and 1500 then
  raise exception 'Question text must contain 5–1500 characters';
 end if;
 if jsonb_typeof(p_options) is distinct from 'array' then
  raise exception 'Options must be an array';
 end if;
 if jsonb_array_length(p_options) not between 2 and 6 then
  raise exception 'A question must have 2–6 options';
 end if;
 if p_correct_option is null or p_correct_option<0 or p_correct_option>=jsonb_array_length(p_options) then
  raise exception 'Correct option is invalid';
 end if;
 if p_position is null or p_position not between 0 and 500 then
  raise exception 'Question position is invalid';
 end if;
 if exists(select 1 from jsonb_array_elements_text(p_options) as opt(value)
  where char_length(btrim(opt.value)) not between 1 and 300) then
  raise exception 'Each option must contain 1–300 characters';
 end if;
 insert into public.education_practice_questions(test_id,user_id,prompt,options,position)
 values(p_test_id,auth.uid(),btrim(p_prompt),p_options,p_position)
 returning id into v_id;
 insert into public.education_practice_answer_keys(question_id,test_id,user_id,correct_option)
 values(v_id,p_test_id,auth.uid(),p_correct_option);
 update public.education_practice_tests set updated_at=now() where id=p_test_id;
 return v_id;
end;
$$;
revoke all on function public.save_education_practice_question(uuid,text,jsonb,integer,integer) from public,anon;
grant execute on function public.save_education_practice_question(uuid,text,jsonb,integer,integer) to authenticated;

create or replace function public.start_education_practice_attempt(p_test_id uuid)
returns table(attempt_id uuid,expires_at timestamptz,question_count integer)
language plpgsql security definer set search_path=''
as $$
declare v_count integer;v_duration integer;v_id uuid;v_deadline timestamptz;
begin
  perform private.require_aal2_if_enrolled();
 if auth.uid() is null or not exists(
  select 1 from public.education_practice_tests where id=p_test_id and user_id=auth.uid()
 ) then raise exception 'Practice test not found'; end if;
 update public.education_practice_attempts set status='expired',score=0,submitted_at=now()
  where test_id=p_test_id and user_id=auth.uid() and status='in_progress' and expires_at<=now();
 select id,expires_at,question_count into v_id,v_deadline,v_count
  from public.education_practice_attempts
  where test_id=p_test_id and user_id=auth.uid() and status='in_progress' and expires_at>now()
  order by started_at desc limit 1;
 if found then return query select v_id,v_deadline,v_count; return; end if;
 select count(*) into v_count from public.education_practice_questions
  where test_id=p_test_id and user_id=auth.uid();
 if v_count=0 then raise exception 'Add at least one question before taking this test'; end if;
 select duration_minutes into v_duration from public.education_practice_tests
  where id=p_test_id and user_id=auth.uid();
 v_deadline:=now()+make_interval(mins=>v_duration);
 insert into public.education_practice_attempts(test_id,user_id,question_count,expires_at)
 values(p_test_id,auth.uid(),v_count,v_deadline) returning id into v_id;
 return query select v_id,v_deadline,v_count;
end;
$$;
revoke all on function public.start_education_practice_attempt(uuid) from public,anon;
grant execute on function public.start_education_practice_attempt(uuid) to authenticated;

create or replace function public.submit_education_practice_attempt(p_attempt_id uuid,p_answers jsonb)
returns table(attempt_id uuid,score integer,question_count integer,status text)
language plpgsql security definer set search_path=''
as $$
declare v_attempt public.education_practice_attempts%rowtype;v_score integer;
begin
  perform private.require_aal2_if_enrolled();
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 select * into v_attempt from public.education_practice_attempts
  where id=p_attempt_id and user_id=auth.uid() for update;
 if not found then raise exception 'Practice attempt not found'; end if;
 if v_attempt.status<>'in_progress' then raise exception 'This attempt is already closed'; end if;
 if now()>v_attempt.expires_at then
  update public.education_practice_attempts set status='expired',score=0,submitted_at=now()
   where id=p_attempt_id and user_id=auth.uid();
  return query select p_attempt_id,0,v_attempt.question_count,'expired'::text;
  return;
 end if;
 if jsonb_typeof(p_answers) is distinct from 'array' then
  raise exception 'Answers must be an array';
 end if;
 if jsonb_array_length(p_answers)<>v_attempt.question_count then
  raise exception 'Submit one answer for every question';
 end if;
 if exists(select 1 from jsonb_array_elements(p_answers) a
  where a->>'question_id' is null or a->>'selected_option' is null
   or (a->>'question_id') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
   or (a->>'selected_option') !~ '^(-1|[0-5])$') then
  raise exception 'Invalid answer format';
 end if;
 if (select count(distinct a->>'question_id') from jsonb_array_elements(p_answers) a)<>v_attempt.question_count
  or exists(select 1 from jsonb_array_elements(p_answers) a
   join public.education_practice_questions q on q.id=(a->>'question_id')::uuid
   where q.test_id<>v_attempt.test_id or q.user_id<>auth.uid()
    or (a->>'selected_option')::integer>=jsonb_array_length(q.options)) then
  raise exception 'Answers do not match this test';
 end if;
 select count(*) into v_score
 from jsonb_array_elements(p_answers) a
 join public.education_practice_answer_keys k
  on k.question_id=(a->>'question_id')::uuid
 where k.test_id=v_attempt.test_id and k.user_id=auth.uid()
  and k.correct_option=(a->>'selected_option')::integer;
 update public.education_practice_attempts
  set status='submitted',score=v_score,submitted_at=now()
  where id=p_attempt_id and user_id=auth.uid();
 return query select p_attempt_id,v_score,v_attempt.question_count,'submitted'::text;
end;
$$;
revoke all on function public.submit_education_practice_attempt(uuid,jsonb) from public,anon;
grant execute on function public.submit_education_practice_attempt(uuid,jsonb) to authenticated;

commit;
