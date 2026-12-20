-- Allow users to cancel only their own unreviewed payment requests.
-- Transaction records remain available in history and cannot be deleted by users.
begin;

grant update(status) on public.payment_requests to authenticated;

drop policy if exists "Users cancel own unreviewed payment requests" on public.payment_requests;
create policy "Users cancel own unreviewed payment requests"
  on public.payment_requests for update to authenticated
  using (
    (select auth.uid()) = user_id
    and status in ('created','pending')
  )
  with check (
    (select auth.uid()) = user_id
    and status = 'cancelled'
  );

commit;
