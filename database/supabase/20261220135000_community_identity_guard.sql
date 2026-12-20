-- Prevent community author-label impersonation.
-- The display label is derived from the authenticated user's own profile.
begin;

create or replace function private.set_community_author_label()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_label text;
begin
  if auth.uid() is null then
    return new;
  end if;

  select coalesce(
    nullif(btrim(up.display_name), ''),
    nullif(btrim(up.username), ''),
    'Community Member'
  )
  into v_label
  from public.user_profiles up
  where up.id = auth.uid();

  new.author_label := left(coalesce(v_label, 'Community Member'), 40);
  return new;
end;
$function$;

revoke all on function private.set_community_author_label() from public, anon, authenticated;

drop trigger if exists community_posts_set_author_label on public.community_posts;
create trigger community_posts_set_author_label
before insert or update of author_label, user_id on public.community_posts
for each row execute function private.set_community_author_label();

drop trigger if exists community_comments_set_author_label on public.community_comments;
create trigger community_comments_set_author_label
before insert or update of author_label, user_id on public.community_comments
for each row execute function private.set_community_author_label();

commit;
