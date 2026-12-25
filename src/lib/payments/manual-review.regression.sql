-- Rollback-only regression. Use a disposable user and the exact fixture order IDs.
BEGIN;
SELECT set_config('request.jwt.claim.role','service_role',true);
DO $test$
DECLARE oid uuid := current_setting('jenvu.test_order_id')::uuid; uid uuid; before_balance numeric; before_end timestamptz; after_end timestamptz; result jsonb;
BEGIN
 SELECT user_id INTO uid FROM public.payment_orders WHERE id=oid;
 SELECT balance INTO before_balance FROM public.credit_balances WHERE user_id=uid;
 BEGIN
  UPDATE public.payment_orders SET status='approved',decided_by='auto-verify' WHERE id=oid;
  RAISE EXCEPTION 'Automatic approval was allowed';
 EXCEPTION WHEN OTHERS THEN IF SQLERRM='Automatic approval was allowed' THEN RAISE; END IF; END;
 IF EXISTS(SELECT 1 FROM public.payment_orders WHERE id=oid AND status='approved') THEN RAISE EXCEPTION 'Auto approval changed order'; END IF;
 BEGIN
  PERFORM public.approve_reviewed_payment(oid,'ops:test','STALE-HASH');
  RAISE EXCEPTION 'Stale evidence was allowed';
 EXCEPTION WHEN OTHERS THEN IF SQLERRM='Stale evidence was allowed' THEN RAISE; END IF; END;
 SELECT public.approve_reviewed_payment(oid,'ops:test',tx_hash) INTO result FROM public.payment_orders WHERE id=oid;
 SELECT current_period_end INTO before_end FROM public.user_subscriptions WHERE user_id=uid;
 SELECT public.approve_reviewed_payment(oid,'ops:test',tx_hash) INTO result FROM public.payment_orders WHERE id=oid;
 SELECT current_period_end INTO after_end FROM public.user_subscriptions WHERE user_id=uid;
 IF before_end IS DISTINCT FROM after_end OR result->>'alreadyDone'<>'true' THEN RAISE EXCEPTION 'Duplicate renewal'; END IF;
 IF (SELECT balance FROM public.credit_balances WHERE user_id=uid) <> before_balance+47 THEN RAISE EXCEPTION 'Credit duplicated or missing'; END IF;
 IF (SELECT paid_total FROM public.ops_account_payments WHERE user_id=uid) <> 199.5 THEN RAISE EXCEPTION 'Revenue mismatch'; END IF;
 IF (SELECT access_status FROM public.ops_account_payments WHERE user_id=uid) <> 'active' THEN RAISE EXCEPTION 'Access mismatch'; END IF;
 IF has_table_privilege('anon','public.ops_account_payments','SELECT') OR has_table_privilege('authenticated','public.ops_account_payments','SELECT') THEN RAISE EXCEPTION 'Private report exposed'; END IF;
END; $test$;
SELECT 'PASS auto block, stale hash, duplicate credit/time, revenue, active access and private grants' AS result;
ROLLBACK;
