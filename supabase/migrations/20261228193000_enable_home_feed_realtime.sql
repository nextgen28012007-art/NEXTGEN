-- Enable database change events for the public Home Feed.
-- Apply only after review; this migration is intentionally separate from the
-- already-applied Home Feed and Messaging schema migration.
begin;

do $$
declare
  target_table text;
begin
  if not exists (
    select 1 from pg_catalog.pg_publication where pubname = 'supabase_realtime'
  ) then
    raise notice 'supabase_realtime publication is not present; skipping Home Feed publication setup';
    return;
  end if;

  foreach target_table in array array[
    'home_feed_posts',
    'home_feed_likes',
    'home_feed_comments'
  ]
  loop
    if not exists (
      select 1
        from pg_catalog.pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = target_table
    ) then
      execute format(
        'alter publication supabase_realtime add table public.%I',
        target_table
      );
    end if;
  end loop;
end
$$;

commit;
