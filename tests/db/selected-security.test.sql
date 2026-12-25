-- Privileged regression session. Only labelled fixtures are created; all roll back.
BEGIN;
DO $test$
DECLARE
 uid uuid; other_uid uuid; key_id uuid:=gen_random_uuid(); chat_id uuid:=gen_random_uuid();
 share_id uuid:=gen_random_uuid(); parent_id uuid:=gen_random_uuid(); reply_id uuid:=gen_random_uuid();
 saved_date timestamptz; n integer; target_role public.app_role; target_uid uuid;
BEGIN
 SELECT id INTO uid FROM public.profiles WHERE NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=profiles.id AND role='admin') LIMIT 1;
 SELECT id INTO other_uid FROM public.profiles WHERE id<>uid LIMIT 1;
 IF uid IS NULL OR other_uid IS NULL THEN RAISE EXCEPTION 'Two accounts are required for rollback fixtures'; END IF;
 SELECT user_id,role INTO target_uid,target_role FROM public.user_roles LIMIT 1;
 IF target_uid IS NULL THEN RAISE EXCEPTION 'Role fixture missing'; END IF;

 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',gen_random_uuid(),'role','authenticated')::text,true);
 PERFORM set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
 PERFORM set_config('request.jwt.claim.role','authenticated',true);
 EXECUTE 'SET LOCAL ROLE authenticated';
 IF public.has_role(target_uid,target_role) THEN RAISE EXCEPTION 'Cross-user role disclosure'; END IF;
 PERFORM set_config('request.jwt.claim.sub',target_uid::text,true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',target_uid,'role','authenticated')::text,true);
 IF NOT public.has_role(target_uid,target_role) THEN RAISE EXCEPTION 'Own role check broken'; END IF;
 EXECUTE 'RESET ROLE';

 PERFORM set_config('request.jwt.claim.role','service_role',true);
 PERFORM set_config('request.jwt.claims','{"role":"service_role"}',true);
 IF NOT public.has_role(target_uid,target_role) THEN RAISE EXCEPTION 'Service role check broken'; END IF;
 INSERT INTO public.extension_api_keys(id,user_id,name,key_prefix,key_hash,tokens_used,token_limit)
 VALUES(key_id,uid,'Security rollback fixture','test-fixture',key_id::text,25,100);
 INSERT INTO public.playground_conversations(id,user_id,title) VALUES(chat_id,uid,'Security rollback fixture');
 INSERT INTO public.community_posts(id,author_id,body) VALUES(parent_id,uid,'Security rollback parent');
 INSERT INTO public.community_posts(id,author_id,body,parent_post_id) VALUES(reply_id,other_uid,'Security rollback reply',parent_id);
 INSERT INTO public.community_profiles(user_id,handle,location) VALUES(other_uid,'sectest'||substr(replace(gen_random_uuid()::text,'-',''),1,12),'Private fixture') ON CONFLICT(user_id) DO NOTHING;
 INSERT INTO public.founding_applications(user_id,full_name,email,status,document_status,created_at)
 VALUES(uid,'Security approved fixture',gen_random_uuid()||'@example.com','approved','not_submitted',now()+interval '1 day'),
       (uid,'Security pending fixture',gen_random_uuid()||'@example.com','pending','not_submitted',now()+interval '2 days');

 PERFORM set_config('request.jwt.claim.role','authenticated',true);
 PERFORM set_config('request.jwt.claim.sub',uid::text,true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',uid,'role','authenticated')::text,true);
 EXECUTE 'SET LOCAL ROLE authenticated';
 IF NOT public.id_actions_locked(uid) THEN RAISE EXCEPTION 'New pending application hides identity lock'; END IF;
 BEGIN
  UPDATE public.extension_api_keys SET tokens_used=0 WHERE id=key_id;
  RAISE EXCEPTION 'Usage counter reset allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 UPDATE public.extension_api_keys SET name='Renamed security fixture',revoked_at=now() WHERE id=key_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Owner rename/revoke broken'; END IF;
 INSERT INTO public.shared_chat_links(id,user_id,conversation_id,title,turns,created_at)
 VALUES(share_id,uid,chat_id,'Security rollback share','[]','2099-01-01');
 SELECT created_at INTO saved_date FROM public.shared_chat_links WHERE id=share_id;
 IF abs(extract(epoch FROM (saved_date-statement_timestamp())))>1 THEN RAISE EXCEPTION 'Forged share date accepted'; END IF;
 BEGIN
  INSERT INTO public.founding_applications(full_name,email,user_id,status,created_at)
  VALUES('Security rollback applicant','security-fixture@example.com',uid,'pending','2099-01-01');
  RAISE EXCEPTION 'Direct pending application allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 SELECT count(*) INTO n FROM public.community_posts WHERE id=reply_id;
 IF n<>1 THEN RAISE EXCEPTION 'Visible reply read broken'; END IF;
 EXECUTE 'RESET ROLE';
 UPDATE public.community_posts SET deleted_at=now() WHERE id=parent_id;
 EXECUTE 'SET LOCAL ROLE authenticated';
 SELECT count(*) INTO n FROM public.community_posts WHERE id=reply_id;
 IF n<>0 THEN RAISE EXCEPTION 'Removed parent still exposes reply'; END IF;
 EXECUTE 'RESET ROLE';

 INSERT INTO public.user_roles(user_id,role) VALUES(uid,'admin') ON CONFLICT(user_id,role) DO NOTHING;
 EXECUTE 'SET LOCAL ROLE authenticated';
 SELECT count(*) INTO n FROM public.community_profiles WHERE user_id=other_uid;
 IF n<>0 THEN RAISE EXCEPTION 'Admin reads private profile'; END IF;
 EXECUTE 'RESET ROLE';
 IF has_function_privilege('authenticated','public.log_error(text,text,text,text,text,text,text,jsonb)','EXECUTE') THEN RAISE EXCEPTION 'Client can alter trusted incident groups'; END IF;
 IF has_column_privilege('authenticated','public.extension_api_keys','tokens_used','UPDATE') THEN RAISE EXCEPTION 'Usage update grant still present'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_policies WHERE schemaname='storage' AND policyname='community_media_read' AND qual LIKE '%community_parent_visible%') THEN RAISE EXCEPTION 'Media parent policy missing'; END IF;
 RAISE NOTICE 'PASS: role privacy, usage reset denial, owner rename/revoke, server share dates, direct application denial, hidden replies and private profiles';
END $test$;
ROLLBACK;