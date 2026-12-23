create table if not exists public.education_classes (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 160),
  subject text not null check (char_length(subject) between 2 and 100),
  semester text not null default '' check (char_length(semester) <= 80),
  description text not null default '' check (char_length(description) <= 2000),
  youtube_url text not null check (char_length(youtube_url) between 10 and 500),
  video_id text not null check (video_id ~ '^[A-Za-z0-9_-]{11}$'),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists education_classes_published_order_idx
  on public.education_classes (is_published, sort_order, created_at desc);

alter table public.education_classes enable row level security;

drop policy if exists "Published education classes are publicly readable" on public.education_classes;
create policy "Published education classes are publicly readable"
  on public.education_classes for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "Owner can read all education classes" on public.education_classes;
create policy "Owner can read all education classes"
  on public.education_classes for select
  to authenticated
  using ((select private.is_active_owner()));

drop policy if exists "Owner can create education classes" on public.education_classes;
create policy "Owner can create education classes"
  on public.education_classes for insert
  to authenticated
  with check (
    (select private.is_active_owner())
    and created_by = (select auth.uid())
  );

drop policy if exists "Owner can update education classes" on public.education_classes;
create policy "Owner can update education classes"
  on public.education_classes for update
  to authenticated
  using ((select private.is_active_owner()))
  with check (
    (select private.is_active_owner())
    and created_by = (select auth.uid())
  );

drop policy if exists "Owner can delete education classes" on public.education_classes;
create policy "Owner can delete education classes"
  on public.education_classes for delete
  to authenticated
  using ((select private.is_active_owner()));

grant select on public.education_classes to anon, authenticated;
grant insert, update, delete on public.education_classes to authenticated;
