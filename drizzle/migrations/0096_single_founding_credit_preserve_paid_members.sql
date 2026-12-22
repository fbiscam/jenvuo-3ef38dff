CREATE OR REPLACE FUNCTION public.release_founding_credit(_user_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.founding_applications%ROWTYPE; _end timestamptz;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_user_id::text,0));
 SELECT * INTO a FROM public.founding_applications WHERE user_id=_user_id AND status IN ('approved','active') AND document_status='verified' AND documents_verified_at IS NOT NULL AND founding_started_at IS NOT NULL ORDER BY approved_at DESC LIMIT 1 FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 _end:=a.founding_started_at+interval '30 days';
 IF _end<=now() THEN RETURN false; END IF;
 IF EXISTS(SELECT 1 FROM public.credit_lots WHERE user_id=_user_id AND reason='founding_trial_grant' AND granted_at>=a.founding_started_at-interval '1 second') THEN RETURN false; END IF;
 PERFORM public.grant_credits(_user_id,47,'founding_trial_grant',jsonb_build_object('founding',true,'released_after_id',true,'plan_id','ultra','credit_days',30));
 UPDATE public.credit_lots SET expires_at=LEAST(expires_at,_end) WHERE user_id=_user_id AND reason='founding_trial_grant' AND granted_at>=now()-interval '5 seconds';
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.release_founding_credit(uuid) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.release_founding_credit(uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.fund_founding_application_atomic(_application_id uuid,_user_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.founding_applications%ROWTYPE;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_user_id::text,0));
 SELECT * INTO a FROM public.founding_applications WHERE id=_application_id FOR UPDATE;
 IF NOT FOUND OR a.user_id IS DISTINCT FROM _user_id THEN RAISE EXCEPTION 'Member account not linked'; END IF;
 IF a.status='active' THEN RETURN false; END IF;
 IF a.status<>'approved' OR a.document_status<>'verified' OR a.documents_verified_at IS NULL THEN RAISE EXCEPTION 'Verify approved member ID before funding'; END IF;
 PERFORM public.start_founding_month(_user_id);
 SELECT * INTO a FROM public.founding_applications WHERE id=_application_id;
 IF a.founding_started_at IS NULL OR a.founding_started_at+interval '30 days'<=now() THEN RAISE EXCEPTION 'No active Founding period to fund'; END IF;
 PERFORM public.release_founding_credit(_user_id);
 UPDATE public.founding_applications SET status='active',updated_at=now() WHERE id=a.id;
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.fund_founding_application_atomic(uuid,uuid) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.fund_founding_application_atomic(uuid,uuid) TO service_role;