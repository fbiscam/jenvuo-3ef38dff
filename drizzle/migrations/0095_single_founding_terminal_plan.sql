CREATE OR REPLACE FUNCTION public.activate_founding_trial(_user_id uuid, _plan_id text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _end timestamptz:=now()+interval '30 days'; _sub public.user_subscriptions%ROWTYPE;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_user_id::text,0));
 IF NOT EXISTS(SELECT 1 FROM public.founding_applications WHERE user_id=_user_id AND status IN ('approved','active','graduated','verified') AND approved_at IS NOT NULL AND document_status='verified' AND documents_verified_at IS NOT NULL) THEN RAISE EXCEPTION 'Verified approved member required'; END IF;
 SELECT * INTO _sub FROM public.user_subscriptions WHERE user_id=_user_id FOR UPDATE;
 IF FOUND AND _sub.status='active' AND ((_sub.is_trial AND _sub.trial_ends_at>now()) OR (NOT _sub.is_trial AND _sub.plan_id<>'free' AND (_sub.current_period_end IS NULL OR _sub.current_period_end>now()))) THEN RETURN; END IF;
 INSERT INTO public.user_subscriptions(user_id,plan_id,status,current_period_start,current_period_end,billing_interval,is_trial,trial_ends_at,bot_included) VALUES(_user_id,'ultra','active',now(),_end,'monthly',true,_end,false)
 ON CONFLICT(user_id) DO UPDATE SET plan_id='ultra',status='active',current_period_start=now(),current_period_end=_end,billing_interval='monthly',is_trial=true,trial_ends_at=_end,bot_included=false,updated_at=now();
 UPDATE public.profiles SET plan='ultra',updated_at=now() WHERE id=_user_id;
END; $$;
REVOKE ALL ON FUNCTION public.activate_founding_trial(uuid,text) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.activate_founding_trial(uuid,text) TO service_role;
CREATE OR REPLACE FUNCTION public.start_founding_month(_user_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _a public.founding_applications%ROWTYPE;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_user_id::text,0));
 SELECT * INTO _a FROM public.founding_applications WHERE user_id=_user_id AND status IN ('approved','active','graduated','verified') AND approved_at IS NOT NULL ORDER BY approved_at DESC LIMIT 1 FOR UPDATE;
 IF NOT FOUND OR _a.founding_started_at IS NOT NULL THEN RETURN false; END IF;
 IF _a.document_status<>'verified' OR _a.documents_verified_at IS NULL THEN RAISE EXCEPTION 'Verify member ID first'; END IF;
 PERFORM public.activate_founding_trial(_user_id,'ultra');
 UPDATE public.founding_applications SET founding_started_at=now(),requested_plan='ultra',updated_at=now() WHERE id=_a.id;
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.start_founding_month(uuid) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.start_founding_month(uuid) TO service_role;