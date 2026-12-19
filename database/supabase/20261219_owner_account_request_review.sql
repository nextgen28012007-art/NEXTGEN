-- NEXTGEN: Owner-only account request review controls.
-- The active Owner can read the queue and move requests to Reviewing or Rejected.
-- This does not execute account deactivation or deletion.
drop policy if exists "Owner reads all account requests" on public.user_account_requests;
drop policy if exists "Owner reviews account requests" on public.user_account_requests;
drop function if exists private.is_active_owner(uuid);
create or replace function private.is_active_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.user_role_assignments ura
    where ura.user_id = auth.uid()
      and ura.role_code = 'owner'
      and ura.revoked_at is null
  );
$$;
grant usage on schema private to authenticated;
revoke all on function private.is_active_owner() from public, anon;
grant execute on function private.is_active_owner() to authenticated;

create policy "Owner reads all account requests"
on public.user_account_requests for select to authenticated
using (private.is_active_owner());

create policy "Owner reviews account requests"
on public.user_account_requests for update to authenticated
using (private.is_active_owner() and status in ('pending','reviewing'))
with check (
  private.is_active_owner()
  and status in ('reviewing','rejected')
  and reviewed_at is not null
  and reviewer_note is not null
  and char_length(reviewer_note) <= 1000
);
grant update(status, reviewed_at, reviewer_note) on public.user_account_requests to authenticated;

create or replace function private.log_account_request_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status
     or new.reviewer_note is distinct from old.reviewer_note then
    insert into private.audit_logs(actor_user_id, action_code, target_type, target_id, metadata)
    values (
      auth.uid(),
      'account.request.reviewed',
      'account_request',
      new.id::text,
      jsonb_build_object('request_type', new.request_type, 'status', new.status)
    );
  end if;
  return new;
end;
$$;
revoke all on function private.log_account_request_review() from public, anon, authenticated;
drop trigger if exists log_account_request_review on public.user_account_requests;
create trigger log_account_request_review
after update on public.user_account_requests
for each row execute function private.log_account_request_review();
