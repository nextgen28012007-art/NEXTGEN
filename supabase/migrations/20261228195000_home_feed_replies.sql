-- NEXTGEN Home Feed threaded replies and comment management.
begin;

alter table public.home_feed_comments
  add column if not exists parent_comment_id uuid
  references public.home_feed_comments(id) on delete cascade;
grant select (parent_comment_id) on public.home_feed_comments to anon, authenticated;
grant insert (parent_comment_id) on public.home_feed_comments to authenticated;
create index if not exists home_feed_comments_parent_created_idx
  on public.home_feed_comments(parent_comment_id, created_at asc)
  where parent_comment_id is not null;

drop policy if exists home_feed_comments_owner_insert on public.home_feed_comments;
create policy home_feed_comments_owner_insert
on public.home_feed_comments for insert to authenticated
with check (
  user_id = (select auth.uid())
  and char_length(btrim(body)) between 1 and 1000
  and private.can_view_home_feed_post(post_id)
  and exists (
    select 1 from public.home_feed_posts p
    where p.id = post_id
      and not private.has_social_block((select auth.uid()), p.user_id)
  )
  and (
    parent_comment_id is null
    or exists (
      select 1 from public.home_feed_comments parent
      where parent.id = parent_comment_id
        and parent.post_id = home_feed_comments.post_id
    )
  )
);

grant update (body) on public.home_feed_comments to authenticated;
drop policy if exists home_feed_comments_owner_update on public.home_feed_comments;
create policy home_feed_comments_owner_update
on public.home_feed_comments for update to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and char_length(btrim(body)) between 1 and 1000
);

create or replace function private.notify_home_feed_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
  v_parent_owner uuid;
  v_name text;
begin
  select user_id into v_owner
    from public.home_feed_posts where id = new.post_id;
  select coalesce(nullif(display_name,''), nullif(username,''), 'A NEXTGEN user')
    into v_name from public.user_profiles where id = new.user_id;
  if tg_table_name = 'home_feed_likes' then
    perform private.emit_social_notification(v_owner, 'New reaction', v_name || ' liked your post.');
  else
    if new.parent_comment_id is not null then
      select user_id into v_parent_owner
        from public.home_feed_comments where id = new.parent_comment_id;
    end if;
    if v_parent_owner is not null then
      perform private.emit_social_notification(v_parent_owner, 'New reply', v_name || ' replied to your comment.');
    else
      perform private.emit_social_notification(v_owner, 'New comment', v_name || ' commented on your post.');
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.notify_home_feed_activity() from public, anon, authenticated;

commit;
