-- Run only with a freshly created test account: set jenvu.test_user_id first.
-- Every mutation is rolled back; no network verification or real payment is performed.
BEGIN;
SELECT set_config('request.jwt.claim.role','service_role',true);
DO $test$
DECLARE uid uuid := current_setting('jenvu.test_user_id')::uuid; oid uuid; result jsonb; finish timestamptz; prior timestamptz; balance_before numeric; balance_after numeric;
BEGIN
 DELETE FROM public.user_subscriptions WHERE user_id=uid;
 SELECT balance INTO balance_before FROM public.credit_balances WHERE user_id=uid;
 INSERT INTO public.payment_orders(user_id,network,deposit_address,pay_amount_usd,credit_usd,target_plan_id,quoted_plan_price,with_bot) VALUES(uid,'trc20','TEST-NOT-A-PAYMENT',29.5,10,'pro',29,false) RETURNING id INTO oid;
 result := public.approve_payment_order_atomic(oid,'rollback-regression');
 SELECT balance INTO balance_after FROM public.credit_balances WHERE user_id=uid;
 IF (result->>'credited')::numeric <> 10 OR balance_after <> balance_before+10 THEN RAISE EXCEPTION 'Legacy credit failed'; END IF;
 SELECT current_period_end INTO finish FROM public.user_subscriptions WHERE user_id=uid;
 IF abs(extract(epoch FROM (finish - now() - interval '30 days'))) > 2 THEN RAISE EXCEPTION 'First purchase duration failed'; END IF;
 INSERT INTO public.payment_orders(user_id,network,deposit_address,pay_amount_usd,credit_usd,target_plan_id,quoted_plan_price,with_bot) VALUES(uid,'trc20','TEST-NOT-A-PAYMENT',199.5,47,'ultra',199,false) RETURNING id INTO oid;
 result := public.approve_payment_order_atomic(oid,'rollback-regression');
 IF (result->>'credited')::numeric <> 47 THEN RAISE EXCEPTION 'New Ultra credit failed'; END IF;
 SELECT current_period_end INTO finish FROM public.user_subscriptions WHERE user_id=uid;
 IF abs(extract(epoch FROM (finish - now() - interval '30 days'))) > 2 THEN RAISE EXCEPTION 'Switch duration failed'; END IF;
 SELECT balance INTO balance_before FROM public.credit_balances WHERE user_id=uid;
 result := public.approve_payment_order_atomic(oid,'rollback-regression');
 SELECT balance INTO balance_after FROM public.credit_balances WHERE user_id=uid;
 IF result->>'alreadyDone' <> 'true' OR balance_before <> balance_after THEN RAISE EXCEPTION 'Duplicate grant'; END IF;
 prior := finish;
 INSERT INTO public.payment_orders(user_id,network,deposit_address,pay_amount_usd,credit_usd,target_plan_id,quoted_plan_price,with_bot) VALUES(uid,'trc20','TEST-NOT-A-PAYMENT',199.5,47,'ultra',199,false) RETURNING id INTO oid;
 result := public.approve_payment_order_atomic(oid,'rollback-regression');
 SELECT current_period_end INTO finish FROM public.user_subscriptions WHERE user_id=uid;
 IF finish <> prior+interval '30 days' OR (result->>'credited')::numeric <> 47 THEN RAISE EXCEPTION 'Early renewal failed'; END IF;
 UPDATE public.user_subscriptions SET is_trial=true,trial_ends_at=now()+interval '10 days' WHERE user_id=uid;
 INSERT INTO public.payment_orders(user_id,network,deposit_address,pay_amount_usd,credit_usd,target_plan_id,quoted_plan_price,with_bot) VALUES(uid,'trc20','TEST-NOT-A-PAYMENT',199.5,47,'ultra',199,false) RETURNING id INTO oid;
 result := public.approve_payment_order_atomic(oid,'rollback-regression');
 SELECT current_period_end INTO finish FROM public.user_subscriptions WHERE user_id=uid;
 IF abs(extract(epoch FROM (finish - now() - interval '30 days'))) > 2 THEN RAISE EXCEPTION 'Trial-to-paid duration failed'; END IF;
 INSERT INTO public.payment_orders(user_id,network,deposit_address,pay_amount_usd,credit_usd,target_plan_id,quoted_plan_price,with_bot) VALUES(uid,'trc20','TEST-NOT-A-PAYMENT',79.5,35,'ultra',79,false) RETURNING id INTO oid;
 result := public.approve_payment_order_atomic(oid,'rollback-regression');
 IF (result->>'credited')::numeric <> 35 THEN RAISE EXCEPTION 'Old Ultra quote not preserved'; END IF;
END;
$test$;
SELECT 'PASS: legacy quote, exact credit, first period, switch, duplicate, early renewal and trial' AS result;
ROLLBACK;
