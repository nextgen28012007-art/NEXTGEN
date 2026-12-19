-- NEXTGEN AI chat persistence and payment foundation
-- Applied to Supabase project pmxplsuezcyxcvypvkmt on 2026-12-19.

create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default 'New chat' check (char_length(title) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ai_conversations_id_user_unique unique (id,user_id)
);
create index if not exists ai_conversations_user_updated_idx on public.ai_conversations(user_id,updated_at desc);
alter table public.ai_conversations enable row level security;
revoke all on public.ai_conversations from anon;
grant select,insert,update,delete on public.ai_conversations to authenticated;
create policy ai_conversations_select_own on public.ai_conversations for select to authenticated using ((select auth.uid())=user_id);
create policy ai_conversations_insert_own on public.ai_conversations for insert to authenticated with check ((select auth.uid())=user_id);
create policy ai_conversations_update_own on public.ai_conversations for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy ai_conversations_delete_own on public.ai_conversations for delete to authenticated using ((select auth.uid())=user_id);

create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) between 1 and 12000),
  created_at timestamptz not null default now(),
  constraint ai_messages_conversation_owner_fk foreign key (conversation_id,user_id) references public.ai_conversations(id,user_id) on delete cascade
);
create index if not exists ai_messages_conversation_created_idx on public.ai_messages(conversation_id,created_at);
alter table public.ai_messages enable row level security;
revoke all on public.ai_messages from anon;
grant select,insert,delete on public.ai_messages to authenticated;
create policy ai_messages_select_own on public.ai_messages for select to authenticated using ((select auth.uid())=user_id);
create policy ai_messages_insert_own on public.ai_messages for insert to authenticated with check ((select auth.uid())=user_id and exists(select 1 from public.ai_conversations c where c.id=conversation_id and c.user_id=(select auth.uid())));
create policy ai_messages_delete_own on public.ai_messages for delete to authenticated using ((select auth.uid())=user_id);

create table if not exists public.payment_plans (
  plan_code text primary key check (plan_code in ('free','pro','business')),
  display_name text not null check (char_length(display_name) between 1 and 80),
  description text not null default '',
  price_amount numeric(12,2),
  currency text not null default 'BDT' check (currency in ('BDT','USD')),
  billing_interval text not null default 'monthly' check (billing_interval in ('free','monthly','yearly')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (price_amount is null or price_amount>=0)
);
alter table public.payment_plans enable row level security;
revoke all on public.payment_plans from anon;
grant select on public.payment_plans to authenticated;
create policy payment_plans_read_active on public.payment_plans for select to authenticated using (is_active=true);
insert into public.payment_plans(plan_code,display_name,description,price_amount,currency,billing_interval)
values ('free','NEXTGEN Free','Starter access. Pricing is not applicable.',0,'BDT','free'),
('pro','NEXTGEN Pro','Premium plan. Price to be configured by the platform owner.',null,'BDT','monthly'),
('business','NEXTGEN Business','Business plan. Price to be configured by the platform owner.',null,'BDT','monthly')
on conflict(plan_code) do nothing;

create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete restrict,
  plan_code text not null references public.payment_plans(plan_code),
  amount numeric(12,2) not null check (amount>0),
  currency text not null default 'BDT' check (currency in ('BDT','USD')),
  provider text not null check (provider in ('bkash','nagad','manual')),
  status text not null default 'created' check (status in ('created','pending','under_review','paid','failed','cancelled','refunded')),
  customer_reference text check (customer_reference is null or char_length(customer_reference)<=120),
  provider_reference text check (provider_reference is null or char_length(provider_reference)<=160),
  created_at timestamptz not null default now()
);
create index if not exists payment_requests_user_created_idx on public.payment_requests(user_id,created_at desc);
alter table public.payment_requests enable row level security;
revoke all on public.payment_requests from anon,authenticated;
grant select on public.payment_requests to authenticated;
grant insert (user_id,plan_code,amount,currency,provider) on public.payment_requests to authenticated;
create policy payment_requests_select_own_or_owner on public.payment_requests for select to authenticated using ((select auth.uid())=user_id or (select private.is_active_owner()));
create policy payment_requests_insert_own on public.payment_requests for insert to authenticated with check ((select auth.uid())=user_id and status='created' and customer_reference is null and provider_reference is null);
