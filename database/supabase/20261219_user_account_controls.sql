-- NEXTGEN User Panel data export and account request controls.
create table if not exists public.user_account_requests (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 request_type text not null check (request_type in ('deactivate','delete')),
 status text not null default 'pending' check (status in ('pending','reviewing','completed','cancelled','rejected')),
 reason text not null default '' check (char_length(reason) <= 1000),
 requested_at timestamptz not null default now(),
 reviewed_at timestamptz,
 reviewer_note text
);
create index if not exists user_account_requests_user_created_idx on public.user_account_requests(user_id,requested_at desc);
create unique index if not exists user_account_requests_one_pending_per_user on public.user_account_requests(user_id) where status in ('pending','reviewing');
alter table public.user_account_requests enable row level security;
revoke all on public.user_account_requests from anon;
grant select,insert on public.user_account_requests to authenticated;
grant update(status) on public.user_account_requests to authenticated;
create policy "Users read own account requests" on public.user_account_requests for select to authenticated using ((select auth.uid())=user_id);
create policy "Users submit own account requests" on public.user_account_requests for insert to authenticated with check ((select auth.uid())=user_id and status='pending' and reviewed_at is null and reviewer_note is null);
create policy "Users cancel own pending account requests" on public.user_account_requests for update to authenticated using ((select auth.uid())=user_id and status='pending') with check ((select auth.uid())=user_id and status='cancelled');
