DO $migration$
DECLARE original text; corrected text;
BEGIN
 original := pg_get_functiondef('public.approve_payment_order_atomic(uuid,text,text)'::regprocedure);
 corrected := replace(original, 'PERFORM public.set_user_plan(o.user_id,o.target_plan_id,''monthly'');
  END IF;
  PERFORM public.renew_founding_plan(o.user_id,o.target_plan_id);', 'PERFORM public.set_user_plan(o.user_id,o.target_plan_id,''monthly'');
   UPDATE public.user_subscriptions SET status=''active'',is_trial=false,trial_ends_at=NULL,renewal_due_at=current_period_end WHERE user_id=o.user_id;
  ELSE
   PERFORM public.renew_founding_plan(o.user_id,o.target_plan_id);
  END IF;');
 IF corrected = original THEN RAISE EXCEPTION 'Expected payment body not found'; END IF;
 EXECUTE corrected;
END;
$migration$;