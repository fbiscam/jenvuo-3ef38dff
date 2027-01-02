-- Run inside a transaction that is rolled back. Checks the Jan 2 access rules.
BEGIN;
DO $t$
DECLARE u uuid; sid uuid := gen_random_uuid(); pid uuid; rid uuid; c0 int; c1 int; n int;
BEGIN
  SELECT user_id INTO u FROM public.credit_balances LIMIT 1;
  SELECT id, reply_count INTO pid, c0 FROM public.community_posts WHERE deleted_at IS NULL AND parent_post_id IS NULL LIMIT 1;
  PERFORM set_config('request.jwt.claims', json_build_object('sub',u,'role','authenticated','aal','aal1','session_id',sid,'amr',json_build_array(json_build_object('method','password')))::text, true);
  IF has_function_privilege('authenticated','public.community_block_between(uuid)','EXECUTE') THEN RAISE EXCEPTION 'Block check callable directly'; END IF;
  DELETE FROM public.account_email_2fa WHERE user_id=u;
  INSERT INTO public.account_email_2fa(user_id) VALUES (u);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.credit_balances WHERE user_id=u;
  IF n<>0 THEN RAISE EXCEPTION 'Balance readable before the second step'; END IF;
  SELECT count(*) INTO n FROM public.credit_ledger WHERE user_id=u;
  IF n<>0 THEN RAISE EXCEPTION 'Ledger readable before the second step'; END IF;
  BEGIN
    INSERT INTO public.community_reports(reporter_id, post_id, reason, resolver_id) VALUES (u, pid, 'x', u);
    RAISE EXCEPTION 'Report accepted with a resolver';
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN NULL; END;
  RESET ROLE;
  INSERT INTO public.email_2fa_sessions(session_id,user_id) VALUES (sid,u);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.credit_balances WHERE user_id=u;
  IF n<>1 THEN RAISE EXCEPTION 'Balance hidden after the second step'; END IF;
  RESET ROLE;
  IF pid IS NOT NULL THEN
    INSERT INTO public.community_posts(author_id, body, parent_post_id) SELECT author_id, 'check', pid FROM public.community_posts WHERE id=pid RETURNING id INTO rid;
    UPDATE public.community_posts SET deleted_at=now() WHERE id=rid;
    SELECT reply_count INTO c1 FROM public.community_posts WHERE id=pid;
    IF c1<>c0 THEN RAISE EXCEPTION 'Reply count kept a removed reply'; END IF;
  END IF;
  RAISE NOTICE 'PASS: block check, second-step credit reads, report fields and reply counts';
END $t$;
ROLLBACK;
