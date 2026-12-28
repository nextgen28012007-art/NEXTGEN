-- Enforce a 55-day cooldown for Personal Details display-name changes.
-- Apply only after review and explicit approval; this file is not applied to live Supabase.
begin;

alter table public.user_profiles
  add column if not exists display_name_changed_at timestamptz;

create schema if not exists private;

create table if not exists private.user_name_change_history (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  old_display_name text not null,
  new_display_name text not null,
  changed_at timestamptz not null default clock_timestamp()
);

alter table private.user_name_change_history enable row level security;
revoke all on table private.user_name_change_history from public, anon, authenticated;
revoke all on sequence private.user_name_change_history_id_seq from public, anon, authenticated;

create or replace function private.enforce_user_display_name_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_next_change timestamptz;
begin
  if new.display_name is distinct from old.display_name then
    new.display_name := regexp_replace(btrim(coalesce(new.display_name, '')), '[[:space:]]+', ' ', 'g');

    if char_length(new.display_name) < 2 or char_length(new.display_name) > 40 then
      raise exception 'Name must contain 2 to 40 characters.'
        using errcode = '22023';
    end if;

    if new.display_name ~ '[<>]' or new.display_name ~* '(https?://|www\.)'
       or new.display_name ~ '[[:cntrl:]]' then
      raise exception 'Name contains unsupported characters or a URL.'
        using errcode = '22023';
    end if;

    if old.display_name_changed_at is not null then
      v_next_change := old.display_name_changed_at + interval '55 days';
      if v_now < v_next_change then
        raise exception 'Name can only be changed once every 55 days. Try again after %.',
          to_char(v_next_change, 'YYYY-MM-DD HH24:MI TZ')
          using errcode = 'P0001';
      end if;
    end if;

    new.display_name_changed_at := v_now;

    insert into private.user_name_change_history
      (user_id, old_display_name, new_display_name, changed_at)
    values
      (new.id, old.display_name, new.display_name, v_now);
  else
    new.display_name_changed_at := old.display_name_changed_at;
  end if;

  return new;
end;
$$;

revoke all on function private.enforce_user_display_name_change() from public, anon, authenticated;

drop trigger if exists user_profiles_enforce_display_name_cooldown on public.user_profiles;
create trigger user_profiles_enforce_display_name_cooldown
before update of display_name on public.user_profiles
for each row
execute function private.enforce_user_display_name_change();

commit;
