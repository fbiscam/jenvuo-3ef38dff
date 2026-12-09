CREATE OR REPLACE FUNCTION public.approve_payment_order_atomic(_order_id uuid, _by text, _expected_hash text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.payment_orders%ROWTYPE; price numeric; allowance numeric; before_balance numeric; after_balance numeric; added numeric; total_credit numeric; meta jsonb; purchase_offer boolean;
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
  SELECT price_usd,wallet_usd INTO price,allowance FROM public.plans WHERE id=o.target_plan_id AND id IN ('pro','elite','ultra','premium','vip');
  IF NOT FOUND OR price <= 0 OR allowance < 0 THEN RAISE EXCEPTION 'Invalid plan'; END IF;
  IF (coalesce(o.pay_amount_usd,0)+(CASE WHEN o.promo_code IS NOT NULL THEN coalesce(o.bonus_usd,0) ELSE 0 END)+0.01) < price THEN RAISE EXCEPTION 'Payment does not cover plan'; END IF;
  SELECT coalesce(balance,0) INTO before_balance FROM public.credit_balances WHERE user_id=o.user_id FOR UPDATE;
  before_balance := coalesce(before_balance,0);
  IF NOT EXISTS(SELECT 1 FROM public.user_subscriptions WHERE user_id=o.user_id) THEN
   PERFORM public.set_user_plan(o.user_id,o.target_plan_id,'monthly');
  END IF;
  PERFORM public.renew_founding_plan(o.user_id,o.target_plan_id);
  UPDATE public.user_subscriptions SET bot_included=false WHERE user_id=o.user_id;
  SELECT coalesce(balance,0) INTO after_balance FROM public.credit_balances WHERE user_id=o.user_id;
  after_balance := coalesce(after_balance,0);
  added := round(greatest(0,allowance-greatest(0,after_balance-before_balance)),2);
  IF added>0 THEN PERFORM public.grant_credits(o.user_id,added,'plan_credit',meta || jsonb_build_object('plan_id',o.target_plan_id)); END IF;
  total_credit := round(greatest(0,after_balance-before_balance+added),2);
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
REVOKE ALL ON FUNCTION public.approve_payment_order_atomic(uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.approve_payment_order_atomic(uuid,text,text) TO service_role;
CREATE OR REPLACE FUNCTION public.reject_payment_order_atomic(_order_id uuid,_reason text,_by text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.payment_orders%ROWTYPE;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 SELECT * INTO o FROM public.payment_orders WHERE id=_order_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
 IF o.status='rejected' THEN RETURN false; END IF;
 IF o.status NOT IN ('pending','verifying','needs_review') THEN RAISE EXCEPTION 'Order cannot be rejected'; END IF;
 UPDATE public.payment_orders SET status='rejected',reject_reason=_reason,decided_at=now(),decided_by=_by WHERE id=o.id;
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.reject_payment_order_atomic(uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reject_payment_order_atomic(uuid,text,text) TO service_role;
CREATE OR REPLACE FUNCTION public.fund_founding_application_atomic(_application_id uuid,_user_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.founding_applications%ROWTYPE;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 SELECT * INTO a FROM public.founding_applications WHERE id=_application_id FOR UPDATE;
 IF NOT FOUND OR a.user_id IS DISTINCT FROM _user_id THEN RAISE EXCEPTION 'Member account not linked'; END IF;
 IF a.status='active' THEN RETURN false; END IF;
 IF a.status<>'approved' OR a.document_status<>'verified' OR a.documents_verified_at IS NULL THEN RAISE EXCEPTION 'Verify approved member ID before funding'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_user_id::text,0));
 PERFORM public.start_founding_month(_user_id);
 IF NOT EXISTS(SELECT 1 FROM public.user_subscriptions WHERE user_id=_user_id AND status='active' AND is_trial AND trial_ends_at>now()) THEN RAISE EXCEPTION 'No active Founding period to fund'; END IF;
 PERFORM public.release_founding_credit(_user_id);
 UPDATE public.founding_applications SET status='active',updated_at=now() WHERE id=a.id;
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.fund_founding_application_atomic(uuid,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fund_founding_application_atomic(uuid,uuid) TO service_role;