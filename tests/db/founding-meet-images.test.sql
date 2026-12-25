-- Run through a privileged SQL test session, with jenvu.test_user set to a
-- disposable account created for this check. Every change rolls back.
BEGIN;
SELECT set_config('request.jwt.claim.role','service_role',true);
DO $test$
DECLARE
 uid uuid:=current_setting('jenvu.test_user')::uuid;
 app uuid:=gen_random_uuid(); first_image uuid:=gen_random_uuid(); second_image uuid:=gen_random_uuid();
 started timestamptz; ends timestamptz; n integer; before_balance numeric; after_balance numeric;
BEGIN
 UPDATE public.user_subscriptions SET plan_id='free',status='active',is_trial=true,trial_ends_at=now()+interval '7 days',current_period_end=now()+interval '7 days' WHERE user_id=uid;
 IF NOT FOUND THEN RAISE EXCEPTION 'TEST fixture needs the disposable account subscription'; END IF;
 INSERT INTO public.founding_applications(id,user_id,full_name,email,status,approved_at,document_status)
 VALUES(app,uid,'Disposable Meet Test','meet-'||app||'@example.com','approved',now(),'received');
 PERFORM set_config('request.jwt.claim.role','authenticated',true);
 BEGIN
  PERFORM public.complete_founding_meet(app,uid);
  RAISE EXCEPTION 'TEST: a member completed their own verification';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 PERFORM set_config('request.jwt.claim.role','service_role',true);
 BEGIN
  UPDATE public.founding_applications SET document_status='verified',documents_verified_at=now() WHERE id=app;
  RAISE EXCEPTION 'TEST: verification bypass succeeded';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM<>'Complete ID review and Meet first' THEN RAISE; END IF;
 END;
 BEGIN
  PERFORM public.complete_founding_meet(app,uid);
  RAISE EXCEPTION 'TEST: incomplete Meet activated a plan';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM<>'Approved member, ID review and WhatsApp submission required' THEN RAISE; END IF;
 END;
 UPDATE public.founding_applications SET document_status='pending',id_reviewed_at=now(),meet_whatsapp_number='+12025550123',meet_whatsapp_submitted_at=now() WHERE id=app;
 IF NOT public.complete_founding_meet(app,uid) THEN RAISE EXCEPTION 'TEST: completion failed'; END IF;
 SELECT founding_started_at INTO started FROM public.founding_applications WHERE id=app AND document_status='verified' AND status='active';
 SELECT trial_ends_at INTO ends FROM public.user_subscriptions WHERE user_id=uid AND plan_id='ultra' AND is_trial;
 IF started IS NULL OR ends IS NULL OR abs(extract(epoch FROM (ends-started-interval '30 days')))>5 THEN RAISE EXCEPTION 'TEST: expected 30-day plan from Meet completion'; END IF;
 IF public.complete_founding_meet(app,uid) THEN RAISE EXCEPTION 'TEST: duplicate completion changed plan'; END IF;
 SELECT count(*) INTO n FROM public.credit_lots WHERE user_id=uid AND reason='founding_trial_grant' AND granted_at>=started-interval '1 second';
 IF n<>1 THEN RAISE EXCEPTION 'TEST: duplicate or missing grant'; END IF;
 SELECT balance INTO before_balance FROM public.credit_balances WHERE user_id=uid;
 PERFORM public.reserve_image_credit(uid,first_image);
 PERFORM public.reserve_image_credit(uid,second_image);
 SELECT count(*) INTO n FROM public.image_credit_reservations WHERE id IN (first_image,second_image) AND status='pending';
 IF n<>2 THEN RAISE EXCEPTION 'TEST: another pending image blocked this account'; END IF;
 SELECT balance INTO after_balance FROM public.credit_balances WHERE user_id=uid;
 IF before_balance-after_balance<>1.34 THEN RAISE EXCEPTION 'TEST: independent holds not protected'; END IF;
 IF public.reserve_image_credit(uid,first_image) THEN RAISE EXCEPTION 'TEST: duplicate reservation not idempotent'; END IF;
 PERFORM public.settle_image_credit(uid,second_image,12,1080,'{"model":"test"}'::jsonb);
 IF (SELECT status FROM public.image_credit_reservations WHERE id=first_image)<>'pending' THEN RAISE EXCEPTION 'TEST: settlement changed other image'; END IF;
 RAISE NOTICE 'PASS: Meet ordering, bypass prevention, 30-day activation, one grant, independent image holds and settlement';
END $test$;
ROLLBACK;