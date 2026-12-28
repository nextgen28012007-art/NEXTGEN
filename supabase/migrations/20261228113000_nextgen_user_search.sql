-- NEXTGEN public account search and permanent generated IDs.
-- Apply only through an explicitly approved Supabase migration workflow.
begin;

alter table public.user_profiles
  add column if not exists nextgen_id text;

create unique index if not exists user_profiles_nextgen_id_unique
  on public.user_profiles(nextgen_id)
  where nextgen_id is not null;

-- Backfill existing profiles with permanent NG-######## IDs.
do $$
declare
  v_row record;
  v_candidate text;
begin
  for v_row in
    select id from public.user_profiles where nextgen_id is null
  loop
    loop
      v_candidate := 'NG-' || lpad((floor(random() * 100000000)::bigint)::text, 8, '0');
      exit when not exists (
        select 1 from public.user_profiles p where p.nextgen_id = v_candidate
      );
    end loop;
    update public.user_profiles set nextgen_id = v_candidate where id = v_row.id;
  end loop;
end
$$;

create or replace function public.assign_nextgen_id()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_candidate text;
begin
  if new.nextgen_id is null or btrim(new.nextgen_id) = '' then
    loop
      v_candidate := 'NG-' || lpad((floor(random() * 100000000)::bigint)::text, 8, '0');
      exit when not exists (
        select 1 from public.user_profiles p where p.nextgen_id = v_candidate
      );
    end loop;
    new.nextgen_id := v_candidate;
  end if;
  return new;
end;
$$;

drop trigger if exists user_profiles_assign_nextgen_id on public.user_profiles;
create trigger user_profiles_assign_nextgen_id
before insert on public.user_profiles
for each row execute function public.assign_nextgen_id();

revoke all on function public.assign_nextgen_id() from public, anon, authenticated;

-- Search throttling is private and writable only by the SECURITY DEFINER RPC.
create table if not exists public.profile_search_rate_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null,
  request_count integer not null default 0 check (request_count >= 0)
);
alter table public.profile_search_rate_limits enable row level security;
revoke all on public.profile_search_rate_limits from public, anon, authenticated;

create or replace function public.search_nextgen_users(p_query text)
returns table(nextgen_id text, username text, display_name text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_query text := btrim(coalesce(p_query, ''));
  v_count integer;
  v_now timestamptz := clock_timestamp();
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;
  if char_length(v_query) < 2 or char_length(v_query) > 40 then
    raise exception 'Search must contain 2 to 40 characters';
  end if;

  insert into public.profile_search_rate_limits(user_id, window_started_at, request_count)
  values (v_user_id, v_now, 1)
  on conflict (user_id) do update
    set window_started_at = case
          when public.profile_search_rate_limits.window_started_at <= v_now - interval '1 minute'
          then v_now else public.profile_search_rate_limits.window_started_at end,
        request_count = case
          when public.profile_search_rate_limits.window_started_at <= v_now - interval '1 minute'
          then 1 else public.profile_search_rate_limits.request_count + 1 end
  returning request_count into v_count;

  if v_count > 30 then
    raise exception 'Search limit reached. Please wait a minute and try again.';
  end if;

  return query
  select p.nextgen_id, p.username, p.display_name
    from public.user_profiles p
   where p.nextgen_id = upper(v_query)
      or p.username = v_query
      or p.display_name = v_query
      or lower(coalesce(p.username, '')) = lower(v_query)
      or lower(coalesce(p.display_name, '')) = lower(v_query)
      or left(lower(coalesce(p.username, '')), char_length(v_query)) = lower(v_query)
      or left(lower(coalesce(p.display_name, '')), char_length(v_query)) = lower(v_query)
      or position(lower(v_query) in lower(coalesce(p.username, ''))) > 0
      or position(lower(v_query) in lower(coalesce(p.display_name, ''))) > 0
   order by
     case
       when p.nextgen_id = upper(v_query)
         or p.username = v_query
         or p.display_name = v_query then 0
       when lower(coalesce(p.username, '')) = lower(v_query)
         or lower(coalesce(p.display_name, '')) = lower(v_query) then 1
       when left(lower(coalesce(p.username, '')), char_length(v_query)) = lower(v_query)
         or left(lower(coalesce(p.display_name, '')), char_length(v_query)) = lower(v_query) then 2
       else 3
     end,
     coalesce(nullif(p.display_name, ''), p.username, p.nextgen_id)
   limit 20;
end;
$$;

revoke all on function public.search_nextgen_users(text) from public, anon;
grant execute on function public.search_nextgen_users(text) to authenticated;

commit;
