ALTER TABLE public.payment_orders ADD COLUMN quoted_plan_price numeric;
UPDATE public.payment_orders o SET quoted_plan_price = CASE WHEN o.target_plan_id='ultra' AND o.credit_usd=35 THEN 79 ELSE p.price_usd END FROM public.plans p WHERE p.id=o.target_plan_id;
CREATE OR REPLACE FUNCTION public.approve_payment_order_atomic(_order_id uuid, _by text, _expected_hash text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.payment_orders%ROWTYPE; s public.user_subscriptions%ROWTYPE; price numeric; allowance numeric; total_credit numeric; meta jsonb; purchase_offer boolean; finish timestamptz;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 SELECT * INTO o FROM public.payment_orders WHERE id=_order_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
 IF o.status='approved' THEN RETURN jsonb_build_object('alreadyDone',true,'credited',o.credited_usd); END IF;
 IF o.status NOT IN ('pending','verifying','needs_review') THEN RAISE EXCEPTION 'Order cannot be approved'; END IF;
 IF _expected_hash IS NOT NULL AND (o.status <> 'verifying' OR o.tx_hash IS DISTINCT FROM _expected_hash) THEN RAISE EXCEPTION 'Verification attempt changed'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(o.user_id::text,0));
 meta := jsonb_build_object('order_id',o.id,'network',o.network,'tx_hash',o.tx_hash,'promo_code',o.promo_code,'bonus_usd',coalesce(o.bonus_usd,0),'approved_by',_by);
 purchase_offer := coalesce(o.target_plan_id IS NOT NULL AND o.promo_code IN ('FIRST30','CYBERMONDAY20'),false);
 IF purchase_offer THEN PERFORM public.claim_purchase_promo(o.id); END IF;
 IF o.target_plan_id IS NOT NULL THEN
  SELECT coalesce(o.quoted_plan_price,price_usd),o.credit_usd INTO price,allowance FROM public.plans WHERE id=o.target_plan_id AND id IN ('pro','elite','ultra','premium','vip');
  IF NOT FOUND OR price <= 0 OR allowance < 0 OR allowance IS NULL THEN RAISE EXCEPTION 'Invalid plan'; END IF;
  IF (coalesce(o.pay_amount_usd,0)+(CASE WHEN o.promo_code IS NOT NULL THEN coalesce(o.bonus_usd,0) ELSE 0 END)+0.01) < price THEN RAISE EXCEPTION 'Payment does not cover plan'; END IF;
  SELECT * INTO s FROM public.user_subscriptions WHERE user_id=o.user_id FOR UPDATE;
  finish := now()+interval '30 days';
  IF s.plan_id=o.target_plan_id AND NOT coalesce(s.is_trial,false) AND s.current_period_end>now() THEN finish:=s.current_period_end+interval '30 days'; END IF;
  INSERT INTO public.user_subscriptions(user_id,plan_id,status,is_trial,trial_ends_at,current_period_start,current_period_end,billing_interval,renewal_due_at,bot_included)
  VALUES(o.user_id,o.target_plan_id,'active',false,NULL,now(),finish,'monthly',finish,false)
  ON CONFLICT(user_id) DO UPDATE SET plan_id=EXCLUDED.plan_id,status='active',is_trial=false,trial_ends_at=NULL,current_period_start=now(),current_period_end=finish,billing_interval='monthly',renewal_due_at=finish,renewal_notice_at=NULL,lapsed_plan_id=NULL,lapsed_at=NULL,bot_included=false,updated_at=now();
  UPDATE public.profiles SET plan=o.target_plan_id,updated_at=now() WHERE id=o.user_id;
  UPDATE public.credit_balances SET monthly_allowance=allowance WHERE user_id=o.user_id;
  total_credit := round(allowance,2);
  IF total_credit>0 THEN PERFORM public.grant_credits(o.user_id,total_credit,'plan_credit',meta || jsonb_build_object('plan_id',o.target_plan_id)); END IF;
  UPDATE public.credit_balances SET monthly_allowance=allowance WHERE user_id=o.user_id;
  PERFORM public.convert_referral(o.user_id);
  BEGIN PERFORM public.award_founding_referral_by_user(o.user_id); EXCEPTION WHEN OTHERS THEN NULL; END;
 ELSE
  total_credit := round(greatest(0,coalesce(o.credit_usd,0)),2);
  IF total_credit>0 THEN PERFORM public.grant_credits(o.user_id,total_credit,'topup_crypto',meta); END IF;
 END IF;
 IF o.promo_code IS NOT NULL AND NOT purchase_offer THEN
  INSERT INTO public.promo_redemptions(code,user_id,order_id,pay_amount_usd,bonus_usd) VALUES(o.promo_code,o.user_id,o.id,o.pay_amount_usd,coalesce(o.bonus_usd,0));
  UPDATE public.promo_codes SET used_count=used_count+1 WHERE code=o.promo_code;
 END IF;
 UPDATE public.payment_orders SET status='approved',credited_usd=total_credit,decided_at=now(),decided_by=_by WHERE id=o.id;
 RETURN jsonb_build_object('alreadyDone',false,'credited',total_credit);
END; $$;
REVOKE ALL ON FUNCTION public.approve_payment_order_atomic(uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.approve_payment_order_atomic(uuid,text,text) TO service_role;