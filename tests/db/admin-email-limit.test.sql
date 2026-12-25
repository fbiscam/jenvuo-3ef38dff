-- Privileged regression session. Only labelled fixtures are created; all roll back.
BEGIN;
DO $test$
DECLARE a uuid; b uuid; n integer; ok boolean; old_id uuid;
BEGIN
 SELECT id INTO a FROM public.profiles ORDER BY id LIMIT 1;
 SELECT id INTO b FROM public.profiles WHERE id<>a ORDER BY id LIMIT 1;
 IF a IS NULL OR b IS NULL THEN RAISE EXCEPTION 'Two accounts are required for rollback fixtures'; END IF;
 DELETE FROM public.admin_sent_emails WHERE sent_by IN (a,b) AND created_at > now() - interval '1 hour';
 FOR n IN 1..30 LOOP
  IF NOT public.reserve_admin_email(gen_random_uuid(),a,'support','limit-test@example.com','t','t',NULL,30) THEN RAISE EXCEPTION 'Send % refused below the limit',n; END IF;
 END LOOP;
 IF public.reserve_admin_email(gen_random_uuid(),a,'support','limit-test@example.com','t','t',NULL,30) THEN RAISE EXCEPTION '31st send in an hour allowed'; END IF;
 SELECT count(*) INTO n FROM public.admin_sent_emails WHERE sent_by=a AND to_email='limit-test@example.com';
 IF n<>30 THEN RAISE EXCEPTION 'Refused send was recorded: %',n; END IF;
 IF NOT public.reserve_admin_email(gen_random_uuid(),b,'sales','anyone@another-domain.org','t','t',NULL,30) THEN RAISE EXCEPTION 'Another team member was limited'; END IF;
 -- An attempt older than one hour frees a slot.
 SELECT id INTO old_id FROM public.admin_sent_emails WHERE sent_by=a AND to_email='limit-test@example.com' LIMIT 1;
 UPDATE public.admin_sent_emails SET created_at=now()-interval '61 minutes' WHERE id=old_id;
 IF NOT public.reserve_admin_email(gen_random_uuid(),a,'support','limit-test@example.com','t','t',NULL,30) THEN RAISE EXCEPTION 'Slot not freed after an hour'; END IF;
 IF has_function_privilege('authenticated','public.reserve_admin_email(uuid,uuid,text,text,text,text,uuid,integer)','EXECUTE')
  OR has_function_privilege('anon','public.reserve_admin_email(uuid,uuid,text,text,text,text,uuid,integer)','EXECUTE') THEN RAISE EXCEPTION 'Limit check callable from the browser'; END IF;
 RAISE NOTICE 'admin email limit checks passed';
END $test$;
ROLLBACK;
