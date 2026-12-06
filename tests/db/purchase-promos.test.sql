DO $$
DECLARE
 u uuid := gen_random_uuid();
 first_order uuid := gen_random_uuid();
 second_order uuid := gen_random_uuid();
 event_order uuid := gen_random_uuid();
 blocked boolean;
BEGIN
 BEGIN
  INSERT INTO public.payment_orders(id,user_id,network,deposit_address,pay_amount_usd,credit_usd,bonus_usd,promo_code,target_plan_id,status,created_at)
  VALUES(first_order,u,'trc20','test-only-not-a-wallet',160.30,57.25,68.70,'FIRST30','pro','needs_review','2026-12-06 07:00:00+00'),
        (second_order,u,'trc20','test-only-not-a-wallet',160.30,57.25,68.70,'FIRST30','pro','needs_review','2026-12-06 07:00:00+00');
  PERFORM public.claim_purchase_promo(first_order);
  PERFORM public.claim_purchase_promo(first_order);
  IF (SELECT count(*) FROM public.purchase_promo_claims WHERE user_id=u) <> 1 THEN RAISE EXCEPTION 'same-order retry duplicated claim'; END IF;
  blocked := false;
  BEGIN PERFORM public.claim_purchase_promo(second_order); EXCEPTION WHEN raise_exception THEN blocked:=true; END;
  IF NOT blocked THEN RAISE EXCEPTION 'second FIRST30 order accepted'; END IF;
  UPDATE public.payment_orders SET status='approved' WHERE id=first_order;
  INSERT INTO public.payment_orders(id,user_id,network,deposit_address,pay_amount_usd,credit_usd,bonus_usd,promo_code,target_plan_id,status,created_at)
  VALUES(event_order,u,'trc20','test-only-not-a-wallet',183.20,57.25,45.80,'CYBERMONDAY20','pro','needs_review','2026-12-13 06:56:00+00');
  blocked:=false;
  BEGIN PERFORM public.claim_purchase_promo(event_order); EXCEPTION WHEN raise_exception THEN blocked:=true; END;
  IF NOT blocked THEN RAISE EXCEPTION 'expired event accepted'; END IF;
  UPDATE public.payment_orders SET created_at='2026-12-06 07:00:00+00' WHERE id=event_order;
  PERFORM public.claim_purchase_promo(event_order);
  IF (SELECT count(*) FROM public.purchase_promo_claims WHERE user_id=u) <> 2 THEN RAISE EXCEPTION 'event disallowed existing purchaser'; END IF;
  -- A separate previously paid account cannot use FIRST30.
  UPDATE public.payment_orders SET promo_code=null WHERE id=second_order;
  DELETE FROM public.purchase_promo_claims WHERE user_id=u AND code='FIRST30';
  UPDATE public.payment_orders SET promo_code='FIRST30' WHERE id=second_order;
  blocked:=false;
  BEGIN PERFORM public.claim_purchase_promo(second_order); EXCEPTION WHEN raise_exception THEN blocked:=true; END;
  IF NOT blocked THEN RAISE EXCEPTION 'previous purchaser accepted FIRST30'; END IF;
  IF has_function_privilege('authenticated','public.claim_purchase_promo(uuid)','EXECUTE') OR has_function_privilege('anon','public.claim_purchase_promo(uuid)','EXECUTE') THEN RAISE EXCEPTION 'public promo claim access'; END IF;
  RAISE EXCEPTION 'ROLLBACK_PURCHASE_PROMO_TEST' USING ERRCODE='ZX001';
 EXCEPTION WHEN SQLSTATE 'ZX001' THEN RAISE NOTICE 'Purchase promo checks passed; every temporary row rolled back';
 END;
END $$;
