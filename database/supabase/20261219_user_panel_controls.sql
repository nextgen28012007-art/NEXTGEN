-- Applied to NEXTGEN Supabase project 2026-12-19.
create table if not exists public.user_notification_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 email_product_updates boolean not null default false,
 email_security_alerts boolean not null default true,
 in_app_notifications boolean not null default true,
 updated_at timestamptz not null default now()
);
alter table public.user_notification_preferences enable row level security;
revoke all on public.user_notification_preferences from anon;
grant select,insert,update on public.user_notification_preferences to authenticated;
create policy "Users manage own notification preferences" on public.user_notification_preferences for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);

create table if not exists public.user_notifications (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 category text not null check(category in ('security','account','product','system')),
 title text not null check(char_length(title) between 1 and 140),
 body text not null default '' check(char_length(body)<=1000),
 read_at timestamptz,
 created_at timestamptz not null default now()
);
create index if not exists user_notifications_user_created_idx on public.user_notifications(user_id,created_at desc);
alter table public.user_notifications enable row level security;
revoke all on public.user_notifications from anon;
grant select on public.user_notifications to authenticated;
grant update(read_at) on public.user_notifications to authenticated;
create policy "Users read own notifications" on public.user_notifications for select to authenticated using ((select auth.uid())=user_id);
create policy "Users update own notifications" on public.user_notifications for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);

create table if not exists public.user_privacy_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 profile_discoverable boolean not null default false,
 allow_product_personalization boolean not null default false,
 updated_at timestamptz not null default now()
);
alter table public.user_privacy_preferences enable row level security;
revoke all on public.user_privacy_preferences from anon;
grant select,insert,update on public.user_privacy_preferences to authenticated;
create policy "Users manage own privacy preferences" on public.user_privacy_preferences for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);

create table if not exists public.user_workspace_items (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 item_type text not null check(item_type in ('project','saved_link','note')),
 module_code text not null check(module_code in ('ai','tools','business','education','design','developer','community','general')),
 title text not null check(char_length(title) between 1 and 140),
 description text not null default '' check(char_length(description)<=2000),
 item_data jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists user_workspace_items_user_updated_idx on public.user_workspace_items(user_id,updated_at desc);
alter table public.user_workspace_items enable row level security;
revoke all on public.user_workspace_items from anon;
grant select,insert,update,delete on public.user_workspace_items to authenticated;
create policy "Users manage own workspace items" on public.user_workspace_items for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
