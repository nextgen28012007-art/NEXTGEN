-- Per-account AI request throttling. No client can edit counters directly.
create table if not exists private.ai_request_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0 check (request_count between 0 and 11),
  updated_at timestamptz not null default now()
);

alter table private.ai_request_limits enable row level security;
revoke all on table private.ai_request_limits from anon, authenticated;

create or replace function private.consume_ai_request()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_window_started_at timestamptz;
  v_request_count integer;
  v_now timestamptz := clock_timestamp();
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  insert into private.ai_request_limits(user_id, window_started_at, request_count, updated_at)
  values (v_user_id, v_now, 1, v_now)
  on conflict (user_id) do update
    set window_started_at = case
          when v_now - private.ai_request_limits.window_started_at >= interval '1 minute'
          then v_now else private.ai_request_limits.window_started_at end,
        request_count = case
          when v_now - private.ai_request_limits.window_started_at >= interval '1 minute'
          then 1 else private.ai_request_limits.request_count + 1 end,
        updated_at = v_now
  returning window_started_at, request_count
  into v_window_started_at, v_request_count;

  if v_request_count > 10 then
    raise exception 'AI rate limit reached. Try again in about one minute.'
      using errcode = 'P0001';
  end if;

  return jsonb_build_object(
    'remaining', 10 - v_request_count,
    'reset_at', v_window_started_at + interval '1 minute'
  );
end;
$function$;

revoke all on function private.consume_ai_request() from public, anon;
grant execute on function private.consume_ai_request() to authenticated;

create or replace function public.consume_ai_request()
returns jsonb
language sql
security invoker
set search_path = ''
as $function$
  select private.consume_ai_request();
$function$;

revoke all on function public.consume_ai_request() from public, anon;
grant execute on function public.consume_ai_request() to authenticated;
