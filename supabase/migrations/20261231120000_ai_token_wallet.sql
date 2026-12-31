-- NEXTGEN app-credit wallet. These are product credits, not provider tokens.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create table if not exists private.ai_token_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance integer not null default 1200 check (balance between 0 and 1200),
  last_refill_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table private.ai_token_wallets enable row level security;
revoke all on private.ai_token_wallets from public, anon, authenticated;
grant select, insert, update, delete on private.ai_token_wallets to service_role;

create table if not exists private.ai_token_ledger (
  request_id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  reserved_credits integer not null check (reserved_credits in (20, 50, 80, 110, 140)),
  provider_tokens_used integer null check (provider_tokens_used is null or provider_tokens_used >= 0),
  status text not null default 'reserved' check (status in ('reserved','settled','refunded')),
  created_at timestamptz not null default now(),
  settled_at timestamptz null
);
create index if not exists ai_token_ledger_user_created_idx on private.ai_token_ledger(user_id, created_at desc);
alter table private.ai_token_ledger enable row level security;
revoke all on private.ai_token_ledger from public, anon, authenticated;
grant select, insert, update, delete on private.ai_token_ledger to service_role;

create or replace function private.refresh_ai_token_wallet(p_user_id uuid)
returns table(balance integer, last_refill_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare
  v_wallet private.ai_token_wallets%rowtype;
  v_elapsed_seconds numeric;
  v_earned integer;
  v_now timestamptz := clock_timestamp();
begin
  insert into private.ai_token_wallets(user_id) values (p_user_id) on conflict (user_id) do nothing;
  select * into v_wallet from private.ai_token_wallets where user_id = p_user_id for update;
  v_elapsed_seconds := greatest(0, extract(epoch from (v_now - v_wallet.last_refill_at)));
  v_earned := floor(v_elapsed_seconds / 72)::integer;
  if v_earned > 0 then
    v_wallet.balance := least(1200, v_wallet.balance + v_earned);
    v_wallet.last_refill_at := v_wallet.last_refill_at + make_interval(secs => (v_earned * 72)::double precision);
  end if;
  if v_wallet.balance >= 1200 then v_wallet.last_refill_at := v_now; end if;
  update private.ai_token_wallets set balance=v_wallet.balance,last_refill_at=v_wallet.last_refill_at,updated_at=v_now
    where user_id=p_user_id;
  return query select v_wallet.balance,v_wallet.last_refill_at;
end;
$$;
revoke all on function private.refresh_ai_token_wallet(uuid) from public, anon, authenticated;

create or replace function public.ai_tokens_get_balance(p_user_id uuid)
returns table(balance integer, max_balance integer, refill_per_hour integer, next_refill_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare v_wallet record;
begin
  select * into v_wallet from private.refresh_ai_token_wallet(p_user_id);
  return query select v_wallet.balance,1200,50,
    case when v_wallet.balance >= 1200 then null::timestamptz else v_wallet.last_refill_at + interval '72 seconds' end;
end;
$$;

create or replace function public.ai_tokens_reserve(p_user_id uuid,p_request_id uuid,p_amount integer)
returns table(allowed boolean,balance integer)
language plpgsql security definer set search_path = ''
as $$
declare v_wallet record;
begin
  if p_user_id is null or p_request_id is null or p_amount not in (20,50,80,110,140) then
    raise exception 'Invalid AI credit reservation';
  end if;
  select * into v_wallet from private.refresh_ai_token_wallet(p_user_id);
  if v_wallet.balance < p_amount then
    return query select false,v_wallet.balance; return;
  end if;
  insert into private.ai_token_ledger(request_id,user_id,reserved_credits) values(p_request_id,p_user_id,p_amount);
  update private.ai_token_wallets set balance=balance-p_amount,updated_at=clock_timestamp() where user_id=p_user_id;
  return query select true,v_wallet.balance-p_amount;
end;
$$;

-- Successful requests keep the fixed credit charge; provider usage is telemetry only.
create or replace function public.ai_tokens_settle(p_user_id uuid,p_request_id uuid,p_provider_tokens integer)
returns table(balance integer)
language plpgsql security definer set search_path = ''
as $$
declare v_ledger private.ai_token_ledger%rowtype;
begin
  if p_provider_tokens is null or p_provider_tokens < 0 then raise exception 'Invalid provider usage'; end if;
  select * into v_ledger from private.ai_token_ledger where request_id=p_request_id and user_id=p_user_id for update;
  if not found then raise exception 'AI credit reservation not found'; end if;
  if v_ledger.status='settled' then
    return query select w.balance from private.ai_token_wallets w where w.user_id=p_user_id; return;
  end if;
  if v_ledger.status='refunded' then raise exception 'AI credit reservation was already refunded'; end if;
  update private.ai_token_ledger set provider_tokens_used=p_provider_tokens,status='settled',settled_at=clock_timestamp()
    where request_id=p_request_id;
  return query select w.balance from private.ai_token_wallets w where w.user_id=p_user_id;
end;
$$;

create or replace function public.ai_tokens_refund(p_user_id uuid,p_request_id uuid)
returns table(balance integer)
language plpgsql security definer set search_path = ''
as $$
declare v_ledger private.ai_token_ledger%rowtype;
begin
  select * into v_ledger from private.ai_token_ledger where request_id=p_request_id and user_id=p_user_id for update;
  if not found then raise exception 'AI credit reservation not found'; end if;
  if v_ledger.status='refunded' then
    return query select w.balance from private.ai_token_wallets w where w.user_id=p_user_id; return;
  end if;
  if v_ledger.status='settled' then raise exception 'Settled AI credits cannot be refunded'; end if;
  update private.ai_token_wallets set balance=least(1200,balance+v_ledger.reserved_credits),updated_at=clock_timestamp()
    where user_id=p_user_id;
  update private.ai_token_ledger set status='refunded',settled_at=clock_timestamp() where request_id=p_request_id;
  return query select w.balance from private.ai_token_wallets w where w.user_id=p_user_id;
end;
$$;

revoke all on function public.ai_tokens_get_balance(uuid) from public,anon,authenticated;
revoke all on function public.ai_tokens_reserve(uuid,uuid,integer) from public,anon,authenticated;
revoke all on function public.ai_tokens_settle(uuid,uuid,integer) from public,anon,authenticated;
revoke all on function public.ai_tokens_refund(uuid,uuid) from public,anon,authenticated;
grant execute on function public.ai_tokens_get_balance(uuid) to service_role;
grant execute on function public.ai_tokens_reserve(uuid,uuid,integer) to service_role;
grant execute on function public.ai_tokens_settle(uuid,uuid,integer) to service_role;
grant execute on function public.ai_tokens_refund(uuid,uuid) to service_role;
