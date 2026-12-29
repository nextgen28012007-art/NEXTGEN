-- NEXTGEN private saved-post bookmarks.
begin;
create table if not exists public.home_feed_saved_posts (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  post_id uuid not null references public.home_feed_posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index if not exists home_feed_saved_posts_user_created_idx
  on public.home_feed_saved_posts(user_id, created_at desc);
alter table public.home_feed_saved_posts enable row level security;
revoke all on public.home_feed_saved_posts from anon, authenticated;
grant select, insert, delete on public.home_feed_saved_posts to authenticated;
drop policy if exists home_feed_saved_posts_owner_read on public.home_feed_saved_posts;
create policy home_feed_saved_posts_owner_read on public.home_feed_saved_posts
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists home_feed_saved_posts_owner_insert on public.home_feed_saved_posts;
create policy home_feed_saved_posts_owner_insert on public.home_feed_saved_posts
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and private.can_view_home_feed_post(post_id)
  );
drop policy if exists home_feed_saved_posts_owner_delete on public.home_feed_saved_posts;
create policy home_feed_saved_posts_owner_delete on public.home_feed_saved_posts
  for delete to authenticated using (user_id = (select auth.uid()));
commit;
