-- NEXTGEN module cloud storage migration
-- Applied to Supabase project pmxplsuezcyxcvypvkmt on 2026-12-19.

create table if not exists public.community_posts (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 author_label text not null default 'Community Member' check(char_length(author_label) between 1 and 40),
 post_type text not null default 'discussion' check(post_type in ('discussion','question','study','project')),
 body text not null check(char_length(body) between 1 and 1200), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists community_posts_created_idx on public.community_posts(created_at desc);
create index if not exists community_posts_type_created_idx on public.community_posts(post_type,created_at desc);
create table if not exists public.community_comments (
 id uuid primary key default gen_random_uuid(), post_id uuid not null references public.community_posts(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 author_label text not null default 'Community Member' check(char_length(author_label) between 1 and 40),
 body text not null check(char_length(body) between 1 and 300), created_at timestamptz not null default now()
);
create index if not exists community_comments_post_created_idx on public.community_comments(post_id,created_at);
create table if not exists public.community_reactions (
 post_id uuid not null references public.community_posts(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade, created_at timestamptz not null default now(), primary key(post_id,user_id)
);
create table if not exists public.community_reports (
 id uuid primary key default gen_random_uuid(), post_id uuid not null references public.community_posts(id) on delete cascade,
 reporter_id uuid not null references auth.users(id) on delete cascade,
 reason text not null default 'other' check(reason in ('spam','harassment','misinformation','other')),
 details text check(details is null or char_length(details)<=500), created_at timestamptz not null default now(), unique(post_id,reporter_id)
);
create index if not exists community_reports_created_idx on public.community_reports(created_at desc);
create table if not exists public.design_projects (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(char_length(name) between 1 and 60), design_data jsonb not null check(jsonb_typeof(design_data)='object'),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists design_projects_user_updated_idx on public.design_projects(user_id,updated_at desc);
create table if not exists public.education_enrollments (
 user_id uuid not null references auth.users(id) on delete cascade, course_id text not null check(char_length(course_id) between 1 and 80),
 enrolled_at timestamptz not null default now(), primary key(user_id,course_id)
);
create table if not exists public.education_lesson_progress (
 user_id uuid not null references auth.users(id) on delete cascade, course_id text not null check(char_length(course_id) between 1 and 80),
 lesson_index integer not null check(lesson_index between 0 and 500), completed_at timestamptz not null default now(),
 primary key(user_id,course_id,lesson_index),
 foreign key(user_id,course_id) references public.education_enrollments(user_id,course_id) on delete cascade
);
create table if not exists public.education_quiz_attempts (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 course_id text not null check(char_length(course_id) between 1 and 80), score integer not null check(score between 0 and 100),
 question_count integer not null check(question_count between 1 and 100), attempted_at timestamptz not null default now()
);
create index if not exists education_quiz_attempts_user_idx on public.education_quiz_attempts(user_id,attempted_at desc);
create table if not exists public.developer_snippets (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(char_length(name) between 1 and 80), html_code text not null default '' check(char_length(html_code)<=200000),
 css_code text not null default '' check(char_length(css_code)<=200000), js_code text not null default '' check(char_length(js_code)<=200000),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists developer_snippets_user_updated_idx on public.developer_snippets(user_id,updated_at desc);

alter table public.community_posts enable row level security;
alter table public.community_comments enable row level security;
alter table public.community_reactions enable row level security;
alter table public.community_reports enable row level security;
alter table public.design_projects enable row level security;
alter table public.education_enrollments enable row level security;
alter table public.education_lesson_progress enable row level security;
alter table public.education_quiz_attempts enable row level security;
alter table public.developer_snippets enable row level security;

create policy "Authenticated users read community posts" on public.community_posts for select to authenticated using(true);
create policy "Users create own community posts" on public.community_posts for insert to authenticated with check((select auth.uid())=user_id);
create policy "Users update own community posts" on public.community_posts for update to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "Users delete own community posts" on public.community_posts for delete to authenticated using((select auth.uid())=user_id);
create policy "Authenticated users read community comments" on public.community_comments for select to authenticated using(true);
create policy "Users create own comments" on public.community_comments for insert to authenticated with check((select auth.uid())=user_id);
create policy "Users delete own comments" on public.community_comments for delete to authenticated using((select auth.uid())=user_id);
create policy "Authenticated users read community reactions" on public.community_reactions for select to authenticated using(true);
create policy "Users react as themselves" on public.community_reactions for insert to authenticated with check((select auth.uid())=user_id);
create policy "Users remove own reactions" on public.community_reactions for delete to authenticated using((select auth.uid())=user_id);
create policy "Users read own community reports" on public.community_reports for select to authenticated using((select auth.uid())=reporter_id);
create policy "Users submit own community reports" on public.community_reports for insert to authenticated with check((select auth.uid())=reporter_id);
create policy "Users manage own design projects" on public.design_projects for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "Users manage own education enrollments" on public.education_enrollments for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "Users manage own lesson progress" on public.education_lesson_progress for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "Users manage own quiz attempts" on public.education_quiz_attempts for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "Users manage own developer snippets" on public.developer_snippets for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
grant select,insert,update,delete on public.community_posts,public.community_comments,public.community_reactions,public.community_reports,public.design_projects,public.education_enrollments,public.education_lesson_progress,public.education_quiz_attempts,public.developer_snippets to authenticated;
revoke all on public.community_posts,public.community_comments,public.community_reactions,public.community_reports,public.design_projects,public.education_enrollments,public.education_lesson_progress,public.education_quiz_attempts,public.developer_snippets from anon;
