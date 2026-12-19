-- Restrict order and order-item writes to the atomic order RPC.
-- Direct REST writes would otherwise bypass stock validation/decrement.
revoke insert, update, delete on public.business_orders from authenticated;
revoke insert, update, delete on public.business_order_items from authenticated;
grant select on public.business_orders to authenticated;
grant select on public.business_order_items to authenticated;
