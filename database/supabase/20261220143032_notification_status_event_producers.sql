-- Emit private in-app notifications when a reviewer changes payment or account-request status.
-- Notifications respect each user's in-app preference and never expose transaction references.

create or replace function private.notify_payment_request_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.status is distinct from old.status and new.status in ('paid', 'failed') then
    insert into public.user_notifications(user_id, category, title, body)
    select
      new.user_id,
      'account',
      case when new.status = 'paid' then 'Payment approved' else 'Payment not approved' end,
      case
        when new.status = 'paid'
          then 'Your subscription payment request for plan ' || new.plan_code || ' was approved. Check Subscription & Billing for your plan details.'
        else
          'Your subscription payment request for plan ' || new.plan_code || ' was not approved. Review the payment details or contact support.'
      end
    where coalesce(
      (select p.in_app_notifications
       from public.user_notification_preferences p
       where p.user_id = new.user_id),
      true
    );
  end if;
  return new;
end;
$function$;

revoke all on function private.notify_payment_request_status() from public, anon, authenticated;
drop trigger if exists payment_request_notify_status on public.payment_requests;
create trigger payment_request_notify_status
after update of status on public.payment_requests
for each row execute function private.notify_payment_request_status();

create or replace function private.notify_account_request_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.status is distinct from old.status
     and new.status in ('reviewing', 'completed', 'rejected') then
    insert into public.user_notifications(user_id, category, title, body)
    select
      new.user_id,
      'account',
      case new.status
        when 'reviewing' then 'Account request under review'
        when 'completed' then 'Account request completed'
        else 'Account request not approved'
      end,
      case new.status
        when 'reviewing' then 'Your ' || new.request_type || ' account request is being reviewed.'
        when 'completed' then 'Your ' || new.request_type || ' account request has been marked completed. Contact support if you need more information.'
        else 'Your ' || new.request_type || ' account request was not approved. Contact support if you need help.'
      end
    where coalesce(
      (select p.in_app_notifications
       from public.user_notification_preferences p
       where p.user_id = new.user_id),
      true
    );
  end if;
  return new;
end;
$function$;

revoke all on function private.notify_account_request_status() from public, anon, authenticated;
drop trigger if exists account_request_notify_status on public.user_account_requests;
create trigger account_request_notify_status
after update of status on public.user_account_requests
for each row execute function private.notify_account_request_status();
