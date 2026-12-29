-- NEXTGEN Home Feed feedback and moderation reports.
-- Apply only through the separately approved Supabase migration workflow.
begin;

create table if not exists public.home_feed_feedback (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  post_id uuid not null references public.home_feed_posts(id) on delete cascade,
  action text not null check (action in ('interested','not_interested','hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index if not exists home_feed_feedback_user_action_updated_idx
  on public.home_feed_feedback(user_id, action, updated_at desc);
alter table public.home_feed_feedback enable row level security;
revoke all on public.home_feed_feedback from anon, authenticated;
grant select, insert, update, delete on public.home_feed_feedback to authenticated;
drop policy if exists home_feed_feedback_owner_read on public.home_feed_feedback;
create policy home_feed_feedback_owner_read on public.home_feed_feedback
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists home_feed_feedback_owner_insert on public.home_feed_feedback;
create policy home_feed_feedback_owner_insert on public.home_feed_feedback
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.home_feed_posts p
      where p.id = post_id
        and p.user_id <> (select auth.uid())
        and private.can_view_home_feed_post(p.id)
    )
  );
drop policy if exists home_feed_feedback_owner_update on public.home_feed_feedback;
create policy home_feed_feedback_owner_update on public.home_feed_feedback
  for update to authenticated using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.home_feed_posts p
      where p.id = post_id
        and p.user_id <> (select auth.uid())
        and private.can_view_home_feed_post(p.id)
    )
  );
drop policy if exists home_feed_feedback_owner_delete on public.home_feed_feedback;
create policy home_feed_feedback_owner_delete on public.home_feed_feedback
  for delete to authenticated using (user_id = (select auth.uid()));

create table if not exists public.home_feed_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.home_feed_posts(id) on delete cascade,
  reporter_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  reason text not null check (reason in ('spam','harassment','hate','misinformation','other')),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'pending' check (status in ('pending','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now(),
  unique (post_id, reporter_id)
);
create index if not exists home_feed_reports_status_created_idx
  on public.home_feed_reports(status, created_at desc);
alter table public.home_feed_reports enable row level security;
revoke all on public.home_feed_reports from anon, authenticated;
grant insert (post_id, reporter_id, reason, details) on public.home_feed_reports to authenticated;
grant select on public.home_feed_reports to authenticated;
drop policy if exists home_feed_reports_owner_insert on public.home_feed_reports;
create policy home_feed_reports_owner_insert on public.home_feed_reports
  for insert to authenticated with check (
    reporter_id = (select auth.uid())
    and exists (
      select 1 from public.home_feed_posts p
      where p.id = post_id
        and p.user_id <> (select auth.uid())
        and private.can_view_home_feed_post(p.id)
    )
  );
drop policy if exists home_feed_reports_owner_read on public.home_feed_reports;
create policy home_feed_reports_owner_read on public.home_feed_reports
  for select to authenticated using (reporter_id = (select auth.uid()));

create or replace function public.set_home_feed_feedback_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.set_home_feed_feedback_updated_at() from public, anon, authenticated;
drop trigger if exists home_feed_feedback_updated_at on public.home_feed_feedback;
create trigger home_feed_feedback_updated_at before update on public.home_feed_feedback
for each row execute function public.set_home_feed_feedback_updated_at();

commit;
