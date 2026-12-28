-- NEXTGEN Home Feed reaction types.
begin;
alter table public.home_feed_likes
  add column if not exists reaction text not null default 'like'
  check (reaction in ('like','love','celebrate','support','insightful'));
grant select (reaction) on public.home_feed_likes to anon, authenticated;
grant insert (post_id, user_id, reaction) on public.home_feed_likes to authenticated;
grant update (reaction) on public.home_feed_likes to authenticated;
drop policy if exists home_feed_likes_owner_update on public.home_feed_likes;
create policy home_feed_likes_owner_update
on public.home_feed_likes for update to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and reaction in ('like','love','celebrate','support','insightful')
  and private.can_view_home_feed_post(post_id)
);
commit;
