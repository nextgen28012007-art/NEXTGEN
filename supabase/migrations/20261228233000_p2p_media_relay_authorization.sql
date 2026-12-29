-- Relay authorization is implemented in a private SECURITY DEFINER function;
-- the exposed public RPC is SECURITY INVOKER and has explicit grants.
begin;

create or replace function private.authorize_p2p_media_relay_impl(
  p_conversation_id uuid,
  p_recipient_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and p_recipient_id is not null
    and p_recipient_id <> auth.uid()
    and private.can_access_direct_conversation(p_conversation_id)
    and exists (
      select 1
        from public.direct_conversation_members sender_member
        join public.direct_conversation_members recipient_member
          on recipient_member.conversation_id = sender_member.conversation_id
       where sender_member.conversation_id = p_conversation_id
         and sender_member.user_id = auth.uid()
         and sender_member.left_at is null
         and recipient_member.user_id = p_recipient_id
         and recipient_member.left_at is null
    );
$$;

revoke all on function private.authorize_p2p_media_relay_impl(uuid,uuid) from public, anon;
grant execute on function private.authorize_p2p_media_relay_impl(uuid,uuid) to authenticated;

create or replace function public.authorize_p2p_media_relay(
  p_conversation_id uuid,
  p_recipient_id uuid
)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select private.authorize_p2p_media_relay_impl(p_conversation_id, p_recipient_id);
$$;

revoke all on function public.authorize_p2p_media_relay(uuid,uuid) from public, anon;
grant execute on function public.authorize_p2p_media_relay(uuid,uuid) to authenticated;

commit;
