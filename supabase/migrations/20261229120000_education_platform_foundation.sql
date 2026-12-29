-- NEXTGEN Education platform foundation (additive; preserves legacy education records).
-- Apply only after review in a non-production Supabase project.
create table if not exists public.edu_institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 180),
  institution_type text not null check (institution_type in ('school','college','polytechnic','university','training_center','online_provider')),
  description text not null default '' check (char_length(description) <= 3000),
  status text not null default 'active' check (status in ('active','suspended','archived')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.edu_institution_members (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.edu_institutions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('institution_admin','teacher','student')),
  status text not null default 'active' check (status in ('invited','active','suspended')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (institution_id,user_id)
);
create index if not exists edu_institution_members_user_idx on public.edu_institution_members(user_id,status);
create index if not exists edu_institution_members_institution_role_idx on public.edu_institution_members(institution_id,role,status);

create table if not exists public.edu_courses (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid references public.edu_institutions(id) on delete set null,
  title text not null check (char_length(title) between 3 and 180),
  subject text not null check (char_length(subject) between 2 and 120),
  description text not null default '' check (char_length(description) <= 5000),
  education_level text not null check (education_level in ('School','College','Polytechnic','University','Skills','Online Courses')),
  course_code text not null default '' check (char_length(course_code) <= 60),
  delivery_mode text not null default 'self_paced' check (delivery_mode in ('self_paced','scheduled','hybrid')),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists edu_courses_catalog_idx on public.edu_courses(status,education_level,created_at desc);
create index if not exists edu_courses_institution_idx on public.edu_courses(institution_id,status);

create table if not exists public.edu_chapters (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.edu_courses(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 180),
  description text not null default '' check (char_length(description) <= 2000),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique(course_id,sort_order)
);
create index if not exists edu_chapters_course_order_idx on public.edu_chapters(course_id,sort_order);

create table if not exists public.edu_lessons (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.edu_chapters(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 180),
  lesson_type text not null check (lesson_type in ('youtube','text','pdf_link','external_link')),
  content_url text not null default '' check (char_length(content_url) <= 1000),
  content_text text not null default '' check (char_length(content_text) <= 12000),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  unique(chapter_id,sort_order)
);
create index if not exists edu_lessons_chapter_order_idx on public.edu_lessons(chapter_id,sort_order);

create table if not exists public.edu_enrollments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.edu_courses(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'active' check (status in ('active','completed','withdrawn')),
  enrolled_at timestamptz not null default now(),
  unique(course_id,student_id)
);
create index if not exists edu_enrollments_student_idx on public.edu_enrollments(student_id,status);

create table if not exists public.edu_lesson_progress (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.edu_lessons(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique(lesson_id,student_id)
);

create table if not exists public.edu_assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.edu_courses(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 180),
  instructions text not null default '' check (char_length(instructions) <= 10000),
  due_at timestamptz,
  status text not null default 'draft' check (status in ('draft','published','closed')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);
create table if not exists public.edu_assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.edu_assignments(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  response_text text not null default '' check (char_length(response_text) <= 20000),
  attachment_url text not null default '' check (char_length(attachment_url) <= 1000),
  submitted_at timestamptz not null default now(),
  score numeric(7,2),
  feedback text not null default '' check (char_length(feedback) <= 5000),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  unique(assignment_id,student_id)
);

create table if not exists public.edu_exams (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.edu_courses(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 180),
  exam_type text not null check (exam_type in ('practice','model','chapter','timed','official')),
  duration_minutes integer check (duration_minutes between 1 and 600),
  available_from timestamptz,
  available_until timestamptz,
  status text not null default 'draft' check (status in ('draft','published','closed')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);
create table if not exists public.edu_exam_questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.edu_exams(id) on delete cascade,
  question_text text not null check (char_length(question_text) between 1 and 8000),
  question_type text not null check (question_type in ('mcq','written')),
  options jsonb not null default '[]'::jsonb,
  points numeric(7,2) not null default 1 check (points > 0 and points <= 1000),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  check ((question_type='mcq' and jsonb_typeof(options)='array' and jsonb_array_length(options)>=2) or question_type='written')
);
create table if not exists private.edu_exam_answer_keys (
  question_id uuid primary key references public.edu_exam_questions(id) on delete cascade,
  answer_key jsonb not null,
  updated_by uuid not null references auth.users(id) on delete restrict,
  updated_at timestamptz not null default now()
);

create table if not exists public.edu_exam_attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.edu_exams(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  status text not null default 'in_progress' check (status in ('in_progress','submitted','graded','expired')),
  score numeric(9,2),
  max_score numeric(9,2),
  unique(exam_id,student_id,started_at)
);
create table if not exists public.edu_exam_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.edu_exam_attempts(id) on delete cascade,
  question_id uuid not null references public.edu_exam_questions(id) on delete cascade,
  answer jsonb not null default 'null'::jsonb,
  is_correct boolean,
  awarded_points numeric(7,2),
  checked_at timestamptz,
  unique(attempt_id,question_id)
);

create table if not exists public.edu_certificates (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.edu_courses(id) on delete cascade,
  certificate_code text not null unique,
  issued_at timestamptz not null default now(),
  issued_by uuid not null references auth.users(id) on delete restrict,
  unique(student_id,course_id)
);
create table if not exists public.edu_study_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 180),
  details text not null default '' check (char_length(details) <= 3000),
  due_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.edu_library_items (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid references public.edu_institutions(id) on delete cascade,
  course_id uuid references public.edu_courses(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 180),
  item_type text not null check (item_type in ('pdf_link','youtube','external_link','note')),
  resource_url text not null default '' check (char_length(resource_url) <= 1000),
  description text not null default '' check (char_length(description) <= 3000),
  visibility text not null default 'course' check (visibility in ('public','course','institution')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

-- Membership checks run as a narrowly scoped definer to avoid recursive RLS policies.
create or replace function private.edu_has_institution_role(_institution_id uuid, _roles text[])
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.edu_institution_members m
    where m.institution_id = _institution_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.role = any(_roles)
  );
$$;
revoke all on function private.edu_has_institution_role(uuid,text[]) from public, anon;
grant execute on function private.edu_has_institution_role(uuid,text[]) to authenticated;

-- Enable RLS everywhere before granting browser access.
do $$
declare t text;
begin
  foreach t in array array[
    'edu_institutions','edu_institution_members','edu_courses','edu_chapters','edu_lessons',
    'edu_enrollments','edu_lesson_progress','edu_assignments','edu_assignment_submissions',
    'edu_exams','edu_exam_questions','edu_exam_attempts','edu_exam_answers','edu_certificates',
    'edu_study_plans','edu_library_items'
  ] loop
    execute format('alter table public.%I enable row level security',t);
  end loop;
end $$;
alter table private.edu_exam_answer_keys enable row level security;

-- Institutions and membership.
drop policy if exists edu_institutions_read on public.edu_institutions;
create policy edu_institutions_read on public.edu_institutions for select to authenticated
using (created_by=(select auth.uid()) or (select private.edu_has_institution_role(id,array['institution_admin','teacher','student'])) or (select private.is_active_owner()));
drop policy if exists edu_institutions_create on public.edu_institutions;
create policy edu_institutions_create on public.edu_institutions for insert to authenticated
with check (created_by=(select auth.uid()) and (select private.is_active_owner()));
drop policy if exists edu_institutions_update on public.edu_institutions;
create policy edu_institutions_update on public.edu_institutions for update to authenticated
using ((select private.is_active_owner()) or (select private.edu_has_institution_role(id,array['institution_admin'])))
with check ((select private.is_active_owner()) or (select private.edu_has_institution_role(id,array['institution_admin'])));

drop policy if exists edu_members_read on public.edu_institution_members;
create policy edu_members_read on public.edu_institution_members for select to authenticated
using (user_id=(select auth.uid()) or (select private.edu_has_institution_role(institution_id,array['institution_admin'])) or (select private.is_active_owner()));
drop policy if exists edu_members_add on public.edu_institution_members;
create policy edu_members_add on public.edu_institution_members for insert to authenticated
with check (
  created_by=(select auth.uid()) and (
    (select private.is_active_owner()) or
    ((select private.edu_has_institution_role(institution_id,array['institution_admin'])) and role in ('teacher','student'))
  )
);
drop policy if exists edu_members_update on public.edu_institution_members;
create policy edu_members_update on public.edu_institution_members for update to authenticated
using ((select private.is_active_owner()) or (select private.edu_has_institution_role(institution_id,array['institution_admin'])))
with check ((select private.is_active_owner()) or ((select private.edu_has_institution_role(institution_id,array['institution_admin'])) and role in ('teacher','student')));

-- Courses, chapters and lessons.
drop policy if exists edu_courses_read on public.edu_courses;
create policy edu_courses_read on public.edu_courses for select to anon,authenticated
using (status='published' or created_by=(select auth.uid()) or (institution_id is not null and (select private.edu_has_institution_role(institution_id,array['institution_admin','teacher']))) or (select private.is_active_owner()));
drop policy if exists edu_courses_create on public.edu_courses;
create policy edu_courses_create on public.edu_courses for insert to authenticated
with check (created_by=(select auth.uid()) and institution_id is not null and ((select private.is_active_owner()) or (select private.edu_has_institution_role(institution_id,array['institution_admin','teacher']))));
drop policy if exists edu_courses_update on public.edu_courses;
create policy edu_courses_update on public.edu_courses for update to authenticated
using ((select private.is_active_owner()) or (institution_id is not null and (select private.edu_has_institution_role(institution_id,array['institution_admin','teacher']))))
with check ((select private.is_active_owner()) or (institution_id is not null and (select private.edu_has_institution_role(institution_id,array['institution_admin','teacher']))));

drop policy if exists edu_chapters_read on public.edu_chapters;
create policy edu_chapters_read on public.edu_chapters for select to anon,authenticated
using (exists(select 1 from public.edu_courses c where c.id=course_id and (c.status='published' or c.created_by=(select auth.uid()) or (c.institution_id is not null and (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher']))))));
drop policy if exists edu_chapters_manage on public.edu_chapters;
create policy edu_chapters_manage on public.edu_chapters for all to authenticated
using (exists(select 1 from public.edu_courses c where c.id=course_id and ((select private.is_active_owner()) or (c.institution_id is not null and (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher']))))))
with check (exists(select 1 from public.edu_courses c where c.id=course_id and ((select private.is_active_owner()) or (c.institution_id is not null and (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher']))))));

drop policy if exists edu_lessons_read on public.edu_lessons;
create policy edu_lessons_read on public.edu_lessons for select to anon,authenticated
using (exists(select 1 from public.edu_chapters ch join public.edu_courses c on c.id=ch.course_id where ch.id=edu_lessons.chapter_id and ((c.status='published' and edu_lessons.is_published) or (select private.is_active_owner()) or (c.institution_id is not null and (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher']))))));
drop policy if exists edu_lessons_manage on public.edu_lessons;
create policy edu_lessons_manage on public.edu_lessons for all to authenticated
using (exists(select 1 from public.edu_chapters ch join public.edu_courses c on c.id=ch.course_id where ch.id=chapter_id and ((select private.is_active_owner()) or (c.institution_id is not null and (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher']))))))
with check (exists(select 1 from public.edu_chapters ch join public.edu_courses c on c.id=ch.course_id where ch.id=chapter_id and ((select private.is_active_owner()) or (c.institution_id is not null and (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher']))))));

-- Student-owned enrollment and progress; course managers can read/manage cohort records.
drop policy if exists edu_enrollments_read on public.edu_enrollments;
create policy edu_enrollments_read on public.edu_enrollments for select to authenticated
using (student_id=(select auth.uid()) or exists(select 1 from public.edu_courses c where c.id=edu_enrollments.course_id and (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher']))) or (select private.is_active_owner()));
drop policy if exists edu_enrollments_add on public.edu_enrollments;
create policy edu_enrollments_add on public.edu_enrollments for insert to authenticated
with check (student_id=(select auth.uid()) and exists(select 1 from public.edu_courses c where c.id=edu_enrollments.course_id and c.status='published'));
drop policy if exists edu_progress_owner on public.edu_lesson_progress;
create policy edu_progress_owner on public.edu_lesson_progress for all to authenticated
using (student_id=(select auth.uid()) or (select private.is_active_owner()))
with check (student_id=(select auth.uid()) or (select private.is_active_owner()));

-- Assignments and submissions.
drop policy if exists edu_assignments_read on public.edu_assignments;
create policy edu_assignments_read on public.edu_assignments for select to authenticated
using (status='published' and exists(select 1 from public.edu_enrollments e where e.course_id=edu_assignments.course_id and e.student_id=(select auth.uid())) or exists(select 1 from public.edu_courses c where c.id=edu_assignments.course_id and (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher']))) or (select private.is_active_owner()));
drop policy if exists edu_assignments_manage on public.edu_assignments;
create policy edu_assignments_manage on public.edu_assignments for all to authenticated
using (exists(select 1 from public.edu_courses c where c.id=edu_assignments.course_id and ((select private.is_active_owner()) or (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher'])))))
with check (created_by=(select auth.uid()) and exists(select 1 from public.edu_courses c where c.id=edu_assignments.course_id and ((select private.is_active_owner()) or (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher'])))));
drop policy if exists edu_assignment_submissions_read on public.edu_assignment_submissions;
create policy edu_assignment_submissions_read on public.edu_assignment_submissions for select to authenticated
using (student_id=(select auth.uid()) or exists(select 1 from public.edu_assignments a join public.edu_courses c on c.id=a.course_id where a.id=edu_assignment_submissions.assignment_id and (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher']))) or (select private.is_active_owner()));
drop policy if exists edu_assignment_submissions_add on public.edu_assignment_submissions;
create policy edu_assignment_submissions_add on public.edu_assignment_submissions for insert to authenticated
with check (student_id=(select auth.uid()) and exists(select 1 from public.edu_assignments a where a.id=edu_assignment_submissions.assignment_id and a.status='published'));

-- Exams and questions; answer keys are deliberately stored in the private schema.
drop policy if exists edu_exams_read on public.edu_exams;
create policy edu_exams_read on public.edu_exams for select to authenticated
using (status='published' and exists(select 1 from public.edu_enrollments e where e.course_id=edu_exams.course_id and e.student_id=(select auth.uid())) or exists(select 1 from public.edu_courses c where c.id=edu_exams.course_id and (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher']))) or (select private.is_active_owner()));
drop policy if exists edu_exams_manage on public.edu_exams;
create policy edu_exams_manage on public.edu_exams for all to authenticated
using (exists(select 1 from public.edu_courses c where c.id=edu_exams.course_id and ((select private.is_active_owner()) or (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher'])))))
with check (created_by=(select auth.uid()) and exists(select 1 from public.edu_courses c where c.id=edu_exams.course_id and ((select private.is_active_owner()) or (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher'])))));
drop policy if exists edu_questions_read on public.edu_exam_questions;
create policy edu_questions_read on public.edu_exam_questions for select to authenticated
using (exists(select 1 from public.edu_exams e join public.edu_courses c on c.id=e.course_id where e.id=edu_exam_questions.exam_id and (e.status='published' and exists(select 1 from public.edu_enrollments en where en.course_id=e.course_id and en.student_id=(select auth.uid())) or (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher'])) or (select private.is_active_owner()))));
drop policy if exists edu_questions_manage on public.edu_exam_questions;
create policy edu_questions_manage on public.edu_exam_questions for all to authenticated
using (exists(select 1 from public.edu_exams e join public.edu_courses c on c.id=e.course_id where e.id=edu_exam_questions.exam_id and ((select private.is_active_owner()) or (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher'])))))
with check (exists(select 1 from public.edu_exams e join public.edu_courses c on c.id=e.course_id where e.id=exam_id and ((select private.is_active_owner()) or (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher'])))));
drop policy if exists edu_attempts_read on public.edu_exam_attempts;
create policy edu_attempts_read on public.edu_exam_attempts for select to authenticated
using (student_id=(select auth.uid()) or exists(select 1 from public.edu_exams e join public.edu_courses c on c.id=e.course_id where e.id=exam_id and (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher']))) or (select private.is_active_owner()));
drop policy if exists edu_attempts_add on public.edu_exam_attempts;
create policy edu_attempts_add on public.edu_exam_attempts for insert to authenticated
with check (student_id=(select auth.uid()) and exists(select 1 from public.edu_exams e where e.id=exam_id and e.status='published'));
drop policy if exists edu_answers_read on public.edu_exam_answers;
create policy edu_answers_read on public.edu_exam_answers for select to authenticated
using (exists(select 1 from public.edu_exam_attempts a where a.id=edu_exam_answers.attempt_id and (a.student_id=(select auth.uid()) or (select private.is_active_owner()))));
drop policy if exists edu_answers_add on public.edu_exam_answers;
create policy edu_answers_add on public.edu_exam_answers for insert to authenticated
with check (exists(select 1 from public.edu_exam_attempts a where a.id=edu_exam_answers.attempt_id and a.student_id=(select auth.uid()) and a.status='in_progress'));
drop policy if exists edu_answers_update on public.edu_exam_answers;
create policy edu_answers_update on public.edu_exam_answers for update to authenticated
using (exists(select 1 from public.edu_exam_attempts a where a.id=attempt_id and a.student_id=(select auth.uid()) and a.status='in_progress'))
with check (exists(select 1 from public.edu_exam_attempts a where a.id=attempt_id and a.student_id=(select auth.uid()) and a.status='in_progress'));

-- Private answer keys have no browser grants or policies. Only trusted server functions may access them.
revoke all on private.edu_exam_answer_keys from public, anon, authenticated;

-- Certificates, personal study plans and learning library.
drop policy if exists edu_certificates_read on public.edu_certificates;
create policy edu_certificates_read on public.edu_certificates for select to authenticated
using (student_id=(select auth.uid()) or (select private.is_active_owner()) or exists(select 1 from public.edu_courses c where c.id=course_id and (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher']))));
drop policy if exists edu_certificates_issue on public.edu_certificates;
create policy edu_certificates_issue on public.edu_certificates for insert to authenticated
with check ((select private.is_active_owner()) or exists(select 1 from public.edu_courses c where c.id=course_id and (select private.edu_has_institution_role(c.institution_id,array['institution_admin','teacher']))));
drop policy if exists edu_study_plans_owner on public.edu_study_plans;
create policy edu_study_plans_owner on public.edu_study_plans for all to authenticated
using (user_id=(select auth.uid()))
with check (user_id=(select auth.uid()));
drop policy if exists edu_library_read on public.edu_library_items;
create policy edu_library_read on public.edu_library_items for select to authenticated
using (visibility='public' or created_by=(select auth.uid()) or (course_id is not null and exists(select 1 from public.edu_enrollments e where e.course_id=edu_library_items.course_id and e.student_id=(select auth.uid()))) or (institution_id is not null and (select private.edu_has_institution_role(institution_id,array['institution_admin','teacher','student']))) or (select private.is_active_owner()));
drop policy if exists edu_library_manage on public.edu_library_items;
create policy edu_library_manage on public.edu_library_items for all to authenticated
using ((select private.is_active_owner()) or created_by=(select auth.uid()) or (institution_id is not null and (select private.edu_has_institution_role(institution_id,array['institution_admin','teacher']))))
with check ((select private.is_active_owner()) or (created_by=(select auth.uid()) and institution_id is not null and (select private.edu_has_institution_role(institution_id,array['institution_admin','teacher']))));

grant select on public.edu_courses,public.edu_chapters,public.edu_lessons to anon,authenticated;
grant select,insert,update on public.edu_institutions,public.edu_institution_members,public.edu_courses,public.edu_chapters,public.edu_lessons,public.edu_enrollments,public.edu_lesson_progress,public.edu_assignments,public.edu_assignment_submissions,public.edu_exams,public.edu_exam_questions,public.edu_exam_attempts,public.edu_exam_answers,public.edu_certificates,public.edu_study_plans,public.edu_library_items to authenticated;


-- Expose only the current caller's Owner boolean to the Education UI.
create or replace function public.edu_is_active_owner()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select private.is_active_owner();
$$;
revoke all on function public.edu_is_active_owner() from public, anon;
grant execute on function public.edu_is_active_owner() to authenticated;
