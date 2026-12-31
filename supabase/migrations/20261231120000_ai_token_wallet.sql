-- Private, server-enforced AI token wallets. One token equals one provider-reported
-- input/output token (including image token usage reported by the provider).
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create table if not exists private.ai_token_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance integer not null default 1200 check (balance between 0 and 1200),
  debt_tokens integer not null default 0 check (debt_tokens >= 0),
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
  reserved_tokens integer not null check (reserved_tokens between 1 and 1200),
  actual_tokens integer null check (actual_tokens is null or actual_tokens >= 0),
  status text not null default 'reserved' check (status in ('reserved','settled')),
  created_at timestamptz not null default now(),
  settled_at timestamptz null
);
create index if not exists ai_token_ledger_user_created_idx
  on private.ai_token_ledger(user_id, created_at desc);
alter table private.ai_token_ledger enable row level security;
revoke all on private.ai_token_ledger from public, anon, authenticated;
grant select, insert, update, delete on private.ai_token_ledger to service_role;

create or replace function private.refresh_ai_token_wallet(p_user_id uuid)
returns table(balance integer, debt_tokens integer, last_refill_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_wallet private.ai_token_wallets%rowtype;
  v_elapsed_seconds numeric;
  v_earned integer;
  v_pay_debt integer;
  v_now timestamptz := clock_timestamp();
begin
  insert into private.ai_token_wallets(user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  select * into v_wallet
  from private.ai_token_wallets
  where user_id = p_user_id
  for update;

  v_elapsed_seconds := greatest(0, extract(epoch from (v_now - v_wallet.last_refill_at)));
  v_earned := floor(v_elapsed_seconds / 72)::integer; -- 50 tokens/hour = 1 token/72 seconds

  if v_earned > 0 then
    v_pay_debt := least(v_wallet.debt_tokens, v_earned);
    v_wallet.debt_tokens := v_wallet.debt_tokens - v_pay_debt;
    v_earned := v_earned - v_pay_debt;
    v_wallet.balance := least(1200, v_wallet.balance + v_earned);
    v_wallet.last_refill_at := v_wallet.last_refill_at + make_interval(secs => (floor(v_elapsed_seconds / 72) * 72)::double precision);
  end if;

  if v_wallet.balance >= 1200 and v_wallet.debt_tokens = 0 then
    v_wallet.last_refill_at := v_now;
  end if;

  update private.ai_token_wallets
     set balance = v_wallet.balance,
         debt_tokens = v_wallet.debt_tokens,
         last_refill_at = v_wallet.last_refill_at,
         updated_at = v_now
   where user_id = p_user_id;

  return query select v_wallet.balance, v_wallet.debt_tokens, v_wallet.last_refill_at;
end;
$$;
revoke all on function private.refresh_ai_token_wallet(uuid) from public, anon, authenticated;

create or replace function public.ai_tokens_get_balance(p_user_id uuid)
returns table(balance integer, max_balance integer, refill_per_hour integer, next_refill_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare v_wallet record;
begin
  select * into v_wallet from private.refresh_ai_token_wallet(p_user_id);
  return query select v_wallet.balance, 1200, 50,
    case when v_wallet.balance >= 1200 and v_wallet.debt_tokens = 0
      then null::timestamptz
      else v_wallet.last_refill_at + interval '72 seconds'
    end;
end;
$$;

create or replace function public.ai_tokens_reserve(p_user_id uuid, p_request_id uuid, p_amount integer)
returns table(allowed boolean, balance integer)
language plpgsql
security definer
set search_path = ''
as $$
declare v_wallet record;
begin
  if p_user_id is null or p_request_id is null or p_amount < 1 or p_amount > 1200 then
    raise exception 'Invalid AI token reservation';
  end if;
  select * into v_wallet from private.refresh_ai_token_wallet(p_user_id);
  if v_wallet.balance < p_amount then
    return query select false, v_wallet.balance;
    return;
  end if;
  insert into private.ai_token_ledger(request_id, user_id, reserved_tokens)
  values (p_request_id, p_user_id, p_amount);
  update private.ai_token_wallets as w
     set balance = w.balance - p_amount, updated_at = clock_timestamp()
   where w.user_id = p_user_id;
  return query select true, v_wallet.balance - p_amount;
end;
$$;

create or replace function public.ai_tokens_settle(p_user_id uuid, p_request_id uuid, p_actual_tokens integer)
returns table(balance integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ledger private.ai_token_ledger%rowtype;
  v_wallet private.ai_token_wallets%rowtype;
  v_delta integer;
  v_extra integer;
begin
  if p_actual_tokens is null or p_actual_tokens < 0 then
    raise exception 'Invalid actual token usage';
  end if;
  select * into v_ledger from private.ai_token_ledger
   where request_id = p_request_id and user_id = p_user_id for update;
  if not found then raise exception 'AI token reservation not found'; end if;

  if v_ledger.status = 'settled' then
    return query select w.balance from private.ai_token_wallets as w where w.user_id = p_user_id;
    return;
  end if;

  select * into v_wallet from private.ai_token_wallets where user_id = p_user_id for update;
  v_delta := v_ledger.reserved_tokens - p_actual_tokens;
  if v_delta >= 0 then
    update private.ai_token_wallets as w
       set balance = least(1200, w.balance + v_delta), updated_at = clock_timestamp()
     where w.user_id = p_user_id;
  else
    v_extra := -v_delta;
    if v_wallet.balance >= v_extra then
      update private.ai_token_wallets as w
         set balance = w.balance - v_extra, updated_at = clock_timestamp()
       where w.user_id = p_user_id;
    else
      update private.ai_token_wallets as w
         set debt_tokens = w.debt_tokens + (v_extra - w.balance),
             balance = 0, updated_at = clock_timestamp()
       where w.user_id = p_user_id;
    end if;
  end if;

  update private.ai_token_ledger
     set actual_tokens = p_actual_tokens, status = 'settled', settled_at = clock_timestamp()
   where request_id = p_request_id;
  return query select w.balance from private.ai_token_wallets w where w.user_id = p_user_id;
end;
$$;

revoke all on function public.ai_tokens_get_balance(uuid) from public, anon, authenticated;
revoke all on function public.ai_tokens_reserve(uuid, uuid, integer) from public, anon, authenticated;
revoke all on function public.ai_tokens_settle(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.ai_tokens_get_balance(uuid) to service_role;
grant execute on function public.ai_tokens_reserve(uuid, uuid, integer) to service_role;
grant execute on function public.ai_tokens_settle(uuid, uuid, integer) to service_role;
