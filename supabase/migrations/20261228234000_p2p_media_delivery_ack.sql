-- Recipient-only acknowledgement removes the pending offer after download initiation.
-- Privileged deletion is kept in private schema; public RPC runs as invoker.
begin;

create or replace function private.acknowledge_p2p_media_delivery_impl(p_transfer_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  delete from public.p2p_media_signals
   where transfer_id = p_transfer_id
     and recipient_id = auth.uid()
     and signal_type = 'offer';

  get diagnostics v_deleted = row_count;
  return v_deleted = 1;
end;
$$;

revoke all on function private.acknowledge_p2p_media_delivery_impl(uuid) from public, anon;
grant execute on function private.acknowledge_p2p_media_delivery_impl(uuid) to authenticated;

create or replace function public.acknowledge_p2p_media_delivery(p_transfer_id uuid)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select private.acknowledge_p2p_media_delivery_impl(p_transfer_id);
$$;

revoke all on function public.acknowledge_p2p_media_delivery(uuid) from public, anon;
grant execute on function public.acknowledge_p2p_media_delivery(uuid) to authenticated;

commit;
