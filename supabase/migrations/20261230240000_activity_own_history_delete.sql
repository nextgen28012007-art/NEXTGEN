-- Allow users to remove only their own user-facing activity history.
-- Private audit_logs remain untouched and are never exposed for deletion.
begin;
grant delete on public.account_activity to authenticated;
drop policy if exists users_delete_own_account_activity on public.account_activity;
create policy users_delete_own_account_activity on public.account_activity
 for delete to authenticated using(user_id=(select auth.uid()));
commit;
