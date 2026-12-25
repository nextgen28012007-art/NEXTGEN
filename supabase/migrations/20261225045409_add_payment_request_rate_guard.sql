-- Enforce a per-account limit on payment-request inserts at the database boundary.
-- The advisory transaction lock serializes concurrent inserts for the same account.
-- Successful requests themselves are the counter, so rejected requests do not need
-- a separate counter write that would roll back with the rejected transaction.

CREATE OR REPLACE FUNCTION private.guard_payment_request_rate()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_recent_count integer;
  v_now timestamptz := clock_timestamp();
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Payment request creation time cannot be changed'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required'
      USING ERRCODE = '42501';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text, 20261225)
  );

  SELECT count(*)::integer
    INTO v_recent_count
    FROM public.payment_requests
   WHERE user_id = v_user_id
     AND created_at >= v_now - interval '10 minutes';

  IF v_recent_count >= 3 THEN
    RAISE EXCEPTION 'Payment request limit reached. Try again in 10 minutes.'
      USING ERRCODE = 'P0001';
  END IF;

  NEW.user_id := v_user_id;
  NEW.created_at := v_now;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION private.guard_payment_request_rate() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_payment_request_rate ON public.payment_requests;
CREATE TRIGGER guard_payment_request_rate
BEFORE INSERT OR UPDATE OF created_at
ON public.payment_requests
FOR EACH ROW
EXECUTE FUNCTION private.guard_payment_request_rate();
