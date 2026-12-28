-- NEXTGEN Peer-to-Peer media signaling only.
-- Media bytes are never written to Supabase or another server-side object store.
-- Apply only after review and explicit Owner approval.

begin;

create table if not exists public.p2p_media_signals (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.direct_conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  transfer_id uuid not null,
  signal_type text not null check (signal_type in ('offer','answer','complete','reject')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null default (clock_timestamp() + interval '24 hours'),
  constraint p2p_media_signals_distinct_users check (sender_id <> recipient_id),
  constraint p2p_media_signals_payload_size check (pg_column_size(payload) <= 262144),
  constraint p2p_media_offer_payload_check check (
    signal_type <> 'offer' or (
      jsonb_typeof(payload->'file') = 'object'
      and payload->'file'->>'mime' ~ '^(image|video)/'
      and payload->'file'->>'size' ~ '^[0-9]{1,9});

create index if not exists p2p_media_signals_recipient_created_idx
  on public.p2p_media_signals(recipient_id, created_at)
  where signal_type='offer';
create index if not exists p2p_media_signals_transfer_idx
  on public.p2p_media_signals(transfer_id, created_at);
create index if not exists p2p_media_signals_expiry_idx
  on public.p2p_media_signals(expires_at);

alter table public.p2p_media_signals enable row level security;
alter table public.p2p_media_signals force row level security;

revoke all on public.p2p_media_signals from public, anon;
grant select, insert, delete on public.p2p_media_signals to authenticated;

drop policy if exists p2p_media_signals_participant_read on public.p2p_media_signals;
create policy p2p_media_signals_participant_read
on public.p2p_media_signals for select to authenticated
using (
  expires_at > clock_timestamp()
  and auth.uid() in (sender_id, recipient_id)
  and private.can_access_direct_conversation(conversation_id)
  and exists (
    select 1 from public.direct_conversation_members recipient_member
     where recipient_member.conversation_id = p2p_media_signals.conversation_id
       and recipient_member.user_id = p2p_media_signals.recipient_id
       and recipient_member.left_at is null
  )
);

drop policy if exists p2p_media_signals_participant_insert on public.p2p_media_signals;
create policy p2p_media_signals_participant_insert
on public.p2p_media_signals for insert to authenticated
with check (
  auth.uid() = sender_id
  and sender_id <> recipient_id
  and expires_at > clock_timestamp()
  and expires_at <= clock_timestamp() + interval '24 hours 5 minutes'
  and private.can_access_direct_conversation(conversation_id)
  and exists (
    select 1 from public.direct_conversation_members sender_member
     where sender_member.conversation_id = p2p_media_signals.conversation_id
       and sender_member.user_id = p2p_media_signals.sender_id
       and sender_member.left_at is null
  )
  and exists (
    select 1 from public.direct_conversation_members recipient_member
     where recipient_member.conversation_id = p2p_media_signals.conversation_id
       and recipient_member.user_id = p2p_media_signals.recipient_id
       and recipient_member.left_at is null
  )
);

drop policy if exists p2p_media_signals_participant_delete_expired on public.p2p_media_signals;
create policy p2p_media_signals_participant_delete_expired
on public.p2p_media_signals for delete to authenticated
using (
  auth.uid() in (sender_id, recipient_id)
  and expires_at <= clock_timestamp()
);

do $$
begin
  alter publication supabase_realtime add table public.p2p_media_signals;
exception when duplicate_object then
  null;
end $$;

commit;

      and (payload->'file'->>'size')::bigint between 1 and 104857600
      and jsonb_typeof(payload->'description') = 'object'
    )
  )
);

create index if not exists p2p_media_signals_recipient_created_idx
  on public.p2p_media_signals(recipient_id, created_at)
  where signal_type='offer';
create index if not exists p2p_media_signals_transfer_idx
  on public.p2p_media_signals(transfer_id, created_at);
create index if not exists p2p_media_signals_expiry_idx
  on public.p2p_media_signals(expires_at);

alter table public.p2p_media_signals enable row level security;
alter table public.p2p_media_signals force row level security;

revoke all on public.p2p_media_signals from public, anon;
grant select, insert, delete on public.p2p_media_signals to authenticated;

drop policy if exists p2p_media_signals_participant_read on public.p2p_media_signals;
create policy p2p_media_signals_participant_read
on public.p2p_media_signals for select to authenticated
using (
  expires_at > clock_timestamp()
  and auth.uid() in (sender_id, recipient_id)
  and private.can_access_direct_conversation(conversation_id)
  and exists (
    select 1 from public.direct_conversation_members recipient_member
     where recipient_member.conversation_id = p2p_media_signals.conversation_id
       and recipient_member.user_id = p2p_media_signals.recipient_id
       and recipient_member.left_at is null
  )
);

drop policy if exists p2p_media_signals_participant_insert on public.p2p_media_signals;
create policy p2p_media_signals_participant_insert
on public.p2p_media_signals for insert to authenticated
with check (
  auth.uid() = sender_id
  and sender_id <> recipient_id
  and expires_at > clock_timestamp()
  and expires_at <= clock_timestamp() + interval '24 hours 5 minutes'
  and private.can_access_direct_conversation(conversation_id)
  and exists (
    select 1 from public.direct_conversation_members sender_member
     where sender_member.conversation_id = p2p_media_signals.conversation_id
       and sender_member.user_id = p2p_media_signals.sender_id
       and sender_member.left_at is null
  )
  and exists (
    select 1 from public.direct_conversation_members recipient_member
     where recipient_member.conversation_id = p2p_media_signals.conversation_id
       and recipient_member.user_id = p2p_media_signals.recipient_id
       and recipient_member.left_at is null
  )
);

drop policy if exists p2p_media_signals_participant_delete_expired on public.p2p_media_signals;
create policy p2p_media_signals_participant_delete_expired
on public.p2p_media_signals for delete to authenticated
using (
  auth.uid() in (sender_id, recipient_id)
  and expires_at <= clock_timestamp()
);

do $$
begin
  alter publication supabase_realtime add table public.p2p_media_signals;
exception when duplicate_object then
  null;
end $$;

commit;
