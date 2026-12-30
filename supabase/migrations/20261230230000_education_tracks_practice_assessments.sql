-- Education track taxonomy and private user-created practice assessments.
-- Development branch only. AI generation remains a separate Edge Function integration.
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
create index if not exists education_practice_tests_user_idx on public.education_practice_tests(user_id,updated_at desc);
create table if not exists public.education_practice_questions(
 id uuid primary key default gen_random_uuid(),
 test_id uuid not null references public.education_practice_tests(id) on delete cascade,
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 prompt text not null check(char_length(btrim(prompt)) between 5 and 1500),
 options jsonb not null check(case when jsonb_typeof(options)='array' then jsonb_array_length(options) between 2 and 6 else false end),
 position integer not null default 0 check(position between 0 and 500),
 created_at timestamptz not null default now(),
 unique(test_id,position)
);
create index if not exists education_practice_questions_test_idx on public.education_practice_questions(test_id,position);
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
 score integer not null check(score>=0),
 question_count integer not null check(question_count>0),
 submitted_at timestamptz not null default now()
);
create index if not exists education_practice_attempts_user_idx on public.education_practice_attempts(user_id,submitted_at desc);

alter table public.education_practice_tests enable row level security;
alter table public.education_practice_questions enable row level security;
alter table public.education_practice_answer_keys enable row level security;
alter table public.education_practice_attempts enable row level security;
revoke all on public.education_practice_tests,public.education_practice_questions,public.education_practice_answer_keys,public.education_practice_attempts from anon,authenticated;
grant select,insert,update,delete on public.education_practice_tests to authenticated;
grant select on public.education_practice_questions to authenticated;
grant select on public.education_practice_attempts to authenticated;
drop policy if exists education_practice_tests_owner on public.education_practice_tests;
create policy education_practice_tests_owner on public.education_practice_tests for all to authenticated
 using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
drop policy if exists education_practice_questions_owner_read on public.education_practice_questions;
create policy education_practice_questions_owner_read on public.education_practice_questions for select to authenticated
 using(user_id=(select auth.uid()) and exists(select 1 from public.education_practice_tests t where t.id=test_id and t.user_id=(select auth.uid())));
drop policy if exists education_practice_attempts_owner_read on public.education_practice_attempts;
create policy education_practice_attempts_owner_read on public.education_practice_attempts for select to authenticated
 using(user_id=(select auth.uid()));
-- Answer keys deliberately have no client grants or policies.

create or replace function public.save_education_practice_question(
 p_test_id uuid,p_prompt text,p_options jsonb,p_correct_option integer,p_position integer
) returns uuid language plpgsql security definer set search_path=''
as $$
declare v_id uuid;
begin
 if auth.uid() is null or not exists(select 1 from public.education_practice_tests where id=p_test_id and user_id=auth.uid()) then
  raise exception 'Practice test not found';
 end if;
 if char_length(btrim(coalesce(p_prompt,''))) not between 5 and 1500
  or case when jsonb_typeof(p_options)='array' then jsonb_array_length(p_options) between 2 and 6 else false end is not true
  or case when jsonb_typeof(p_options)='array' then p_correct_option between 0 and jsonb_array_length(p_options)-1 else false end is not true
  or p_position<0 or p_position>500 then raise exception 'Invalid question details'; end if;
 if exists(select 1 from jsonb_array_elements_text(p_options) x where char_length(btrim(x)) not between 1 and 300) then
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

create or replace function public.submit_education_practice_attempt(p_test_id uuid,p_answers jsonb)
returns table(attempt_id uuid,score integer,question_count integer)
language plpgsql security definer set search_path=''
as $$
declare v_total integer;v_score integer;v_attempt uuid;
begin
 if auth.uid() is null or not exists(select 1 from public.education_practice_tests where id=p_test_id and user_id=auth.uid()) then
  raise exception 'Practice test not found';
 end if;
 if jsonb_typeof(p_answers) is distinct from 'array' then raise exception 'Answers must be an array'; end if;
 select count(*) into v_total from public.education_practice_questions where test_id=p_test_id and user_id=auth.uid();
 if v_total=0 or jsonb_array_length(p_answers)<>v_total then raise exception 'Submit one answer for every question'; end if;
 if exists(select 1 from jsonb_array_elements(p_answers) a
  where not (a ? 'question_id') or not (a ? 'selected_option')
   or (a->>'question_id') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}
 if (select count(distinct a->>'question_id') from jsonb_array_elements(p_answers) a)<>v_total
  or exists(select 1 from jsonb_array_elements(p_answers) a
   where not exists(select 1 from public.education_practice_questions q
    where q.id=(a->>'question_id')::uuid and q.test_id=p_test_id and q.user_id=auth.uid())) then
  raise exception 'Answers do not match this test'; end if;
 select count(*) into v_score from jsonb_array_elements(p_answers) a
 join public.education_practice_answer_keys k on k.question_id=(a->>'question_id')::uuid
 where k.test_id=p_test_id and k.user_id=auth.uid() and k.correct_option=(a->>'selected_option')::integer;
 insert into public.education_practice_attempts(test_id,user_id,score,question_count)
 values(p_test_id,auth.uid(),v_score,v_total) returning id into v_attempt;
 return query select v_attempt,v_score,v_total;
end;
$$;
revoke all on function public.submit_education_practice_attempt(uuid,jsonb) from public,anon;
grant execute on function public.submit_education_practice_attempt(uuid,jsonb) to authenticated;
commit;
 or (a->>'selected_option') !~ '^[0-5] then raise exception 'Invalid answer format'; end if;
 if (select count(distinct a->>'question_id') from jsonb_array_elements(p_answers) a)<>v_total
  or exists(select 1 from jsonb_array_elements(p_answers) a
   where not exists(select 1 from public.education_practice_questions q
    where q.id=(a->>'question_id')::uuid and q.test_id=p_test_id and q.user_id=auth.uid())) then
  raise exception 'Answers do not match this test'; end if;
 select count(*) into v_score from jsonb_array_elements(p_answers) a
 join public.education_practice_answer_keys k on k.question_id=(a->>'question_id')::uuid
 where k.test_id=p_test_id and k.user_id=auth.uid() and k.correct_option=(a->>'selected_option')::integer;
 insert into public.education_practice_attempts(test_id,user_id,score,question_count)
 values(p_test_id,auth.uid(),v_score,v_total) returning id into v_attempt;
 return query select v_attempt,v_score,v_total;
end;
$$;
revoke all on function public.submit_education_practice_attempt(uuid,jsonb) from public,anon;
grant execute on function public.submit_education_practice_attempt(uuid,jsonb) to authenticated;
commit;
) then raise exception 'Invalid answer format'; end if;
 if (select count(distinct a->>'question_id') from jsonb_array_elements(p_answers) a)<>v_total
  or exists(select 1 from jsonb_array_elements(p_answers) a
   where not exists(select 1 from public.education_practice_questions q
    where q.id=(a->>'question_id')::uuid and q.test_id=p_test_id and q.user_id=auth.uid())) then
  raise exception 'Answers do not match this test'; end if;
 select count(*) into v_score from jsonb_array_elements(p_answers) a
 join public.education_practice_answer_keys k on k.question_id=(a->>'question_id')::uuid
 where k.test_id=p_test_id and k.user_id=auth.uid() and k.correct_option=(a->>'selected_option')::integer;
 insert into public.education_practice_attempts(test_id,user_id,score,question_count)
 values(p_test_id,auth.uid(),v_score,v_total) returning id into v_attempt;
 return query select v_attempt,v_score,v_total;
end;
$$;
revoke all on function public.submit_education_practice_attempt(uuid,jsonb) from public,anon;
grant execute on function public.submit_education_practice_attempt(uuid,jsonb) to authenticated;
commit;

   or (a->>'selected_option') !~ '^[0-5]
 if (select count(distinct a->>'question_id') from jsonb_array_elements(p_answers) a)<>v_total
  or exists(select 1 from jsonb_array_elements(p_answers) a
   where not exists(select 1 from public.education_practice_questions q
    where q.id=(a->>'question_id')::uuid and q.test_id=p_test_id and q.user_id=auth.uid())) then
  raise exception 'Answers do not match this test'; end if;
 select count(*) into v_score from jsonb_array_elements(p_answers) a
 join public.education_practice_answer_keys k on k.question_id=(a->>'question_id')::uuid
 where k.test_id=p_test_id and k.user_id=auth.uid() and k.correct_option=(a->>'selected_option')::integer;
 insert into public.education_practice_attempts(test_id,user_id,score,question_count)
 values(p_test_id,auth.uid(),v_score,v_total) returning id into v_attempt;
 return query select v_attempt,v_score,v_total;
end;
$$;
revoke all on function public.submit_education_practice_attempt(uuid,jsonb) from public,anon;
grant execute on function public.submit_education_practice_attempt(uuid,jsonb) to authenticated;
commit;
 or (a->>'selected_option') !~ '^[0-5] then raise exception 'Invalid answer format'; end if;
 if (select count(distinct a->>'question_id') from jsonb_array_elements(p_answers) a)<>v_total
  or exists(select 1 from jsonb_array_elements(p_answers) a
   where not exists(select 1 from public.education_practice_questions q
    where q.id=(a->>'question_id')::uuid and q.test_id=p_test_id and q.user_id=auth.uid())) then
  raise exception 'Answers do not match this test'; end if;
 select count(*) into v_score from jsonb_array_elements(p_answers) a
 join public.education_practice_answer_keys k on k.question_id=(a->>'question_id')::uuid
 where k.test_id=p_test_id and k.user_id=auth.uid() and k.correct_option=(a->>'selected_option')::integer;
 insert into public.education_practice_attempts(test_id,user_id,score,question_count)
 values(p_test_id,auth.uid(),v_score,v_total) returning id into v_attempt;
 return query select v_attempt,v_score,v_total;
end;
$$;
revoke all on function public.submit_education_practice_attempt(uuid,jsonb) from public,anon;
grant execute on function public.submit_education_practice_attempt(uuid,jsonb) to authenticated;
commit;
) then raise exception 'Invalid answer format'; end if;
 if (select count(distinct a->>'question_id') from jsonb_array_elements(p_answers) a)<>v_total
  or exists(select 1 from jsonb_array_elements(p_answers) a
   where not exists(select 1 from public.education_practice_questions q
    where q.id=(a->>'question_id')::uuid and q.test_id=p_test_id and q.user_id=auth.uid())) then
  raise exception 'Answers do not match this test'; end if;
 select count(*) into v_score from jsonb_array_elements(p_answers) a
 join public.education_practice_answer_keys k on k.question_id=(a->>'question_id')::uuid
 where k.test_id=p_test_id and k.user_id=auth.uid() and k.correct_option=(a->>'selected_option')::integer;
 insert into public.education_practice_attempts(test_id,user_id,score,question_count)
 values(p_test_id,auth.uid(),v_score,v_total) returning id into v_attempt;
 return query select v_attempt,v_score,v_total;
end;
$$;
revoke all on function public.submit_education_practice_attempt(uuid,jsonb) from public,anon;
grant execute on function public.submit_education_practice_attempt(uuid,jsonb) to authenticated;
commit;
 then raise exception 'Invalid answer format'; end if;
 if (select count(distinct a->>'question_id') from jsonb_array_elements(p_answers) a)<>v_total
  or exists(select 1 from jsonb_array_elements(p_answers) a
   where not exists(select 1 from public.education_practice_questions q
    where q.id=(a->>'question_id')::uuid and q.test_id=p_test_id and q.user_id=auth.uid())) then
  raise exception 'Answers do not match this test'; end if;
 select count(*) into v_score from jsonb_array_elements(p_answers) a
 join public.education_practice_answer_keys k on k.question_id=(a->>'question_id')::uuid
 where k.test_id=p_test_id and k.user_id=auth.uid() and k.correct_option=(a->>'selected_option')::integer;
 insert into public.education_practice_attempts(test_id,user_id,score,question_count)
 values(p_test_id,auth.uid(),v_score,v_total) returning id into v_attempt;
 return query select v_attempt,v_score,v_total;
end;
$$;
revoke all on function public.submit_education_practice_attempt(uuid,jsonb) from public,anon;
grant execute on function public.submit_education_practice_attempt(uuid,jsonb) to authenticated;
commit;
 or (a->>'selected_option') !~ '^[0-5] then raise exception 'Invalid answer format'; end if;
 if (select count(distinct a->>'question_id') from jsonb_array_elements(p_answers) a)<>v_total
  or exists(select 1 from jsonb_array_elements(p_answers) a
   where not exists(select 1 from public.education_practice_questions q
    where q.id=(a->>'question_id')::uuid and q.test_id=p_test_id and q.user_id=auth.uid())) then
  raise exception 'Answers do not match this test'; end if;
 select count(*) into v_score from jsonb_array_elements(p_answers) a
 join public.education_practice_answer_keys k on k.question_id=(a->>'question_id')::uuid
 where k.test_id=p_test_id and k.user_id=auth.uid() and k.correct_option=(a->>'selected_option')::integer;
 insert into public.education_practice_attempts(test_id,user_id,score,question_count)
 values(p_test_id,auth.uid(),v_score,v_total) returning id into v_attempt;
 return query select v_attempt,v_score,v_total;
end;
$$;
revoke all on function public.submit_education_practice_attempt(uuid,jsonb) from public,anon;
grant execute on function public.submit_education_practice_attempt(uuid,jsonb) to authenticated;
commit;
) then raise exception 'Invalid answer format'; end if;
 if (select count(distinct a->>'question_id') from jsonb_array_elements(p_answers) a)<>v_total
  or exists(select 1 from jsonb_array_elements(p_answers) a
   where not exists(select 1 from public.education_practice_questions q
    where q.id=(a->>'question_id')::uuid and q.test_id=p_test_id and q.user_id=auth.uid())) then
  raise exception 'Answers do not match this test'; end if;
 select count(*) into v_score from jsonb_array_elements(p_answers) a
 join public.education_practice_answer_keys k on k.question_id=(a->>'question_id')::uuid
 where k.test_id=p_test_id and k.user_id=auth.uid() and k.correct_option=(a->>'selected_option')::integer;
 insert into public.education_practice_attempts(test_id,user_id,score,question_count)
 values(p_test_id,auth.uid(),v_score,v_total) returning id into v_attempt;
 return query select v_attempt,v_score,v_total;
end;
$$;
revoke all on function public.submit_education_practice_attempt(uuid,jsonb) from public,anon;
grant execute on function public.submit_education_practice_attempt(uuid,jsonb) to authenticated;
commit;
