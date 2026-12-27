CREATE OR REPLACE FUNCTION public.register_account_device_session(_user_id uuid,_session_id uuid,_user_agent text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE started timestamptz; ua text; kind text; existing record; BEGIN
IF auth.role() IS DISTINCT FROM 'service_role' AND NOT (auth.role()='authenticated' AND _user_id=auth.uid() AND _session_id::text=auth.jwt()->>'session_id') THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
SELECT created_at,coalesce(nullif(user_agent,''),_user_agent,'') INTO started,ua FROM auth.sessions WHERE id=_session_id AND user_id=_user_id AND (not_after IS NULL OR not_after>now());
IF NOT FOUND THEN RETURN false; END IF;
SELECT user_id,revoked_at INTO existing FROM public.account_device_sessions WHERE session_id=_session_id;
IF FOUND THEN RETURN existing.user_id=_user_id AND existing.revoked_at IS NULL; END IF;
PERFORM pg_advisory_xact_lock(hashtextextended('device_sessions:'||_user_id::text,0));
kind:=CASE WHEN ua ~* 'iPhone|iPod' OR (ua ~* 'Android' AND ua ~* 'Mobile' AND ua !~* 'Tablet') THEN 'mobile' ELSE 'desktop' END;
INSERT INTO public.account_device_sessions(session_id,user_id,device_kind,signed_in_at) VALUES(_session_id,_user_id,kind,started) ON CONFLICT(session_id) DO NOTHING;
SELECT device_kind INTO kind FROM public.account_device_sessions WHERE session_id=_session_id AND user_id=_user_id;
UPDATE public.account_device_sessions SET revoked_at=now() WHERE session_id IN (
 SELECT d.session_id FROM public.account_device_sessions d JOIN auth.sessions s ON s.id=d.session_id AND s.user_id=d.user_id
 WHERE d.user_id=_user_id AND d.device_kind=kind AND d.revoked_at IS NULL AND (s.not_after IS NULL OR s.not_after>now())
 ORDER BY d.signed_in_at DESC,d.session_id DESC OFFSET (CASE WHEN kind='mobile' THEN 1 ELSE 2 END));
RETURN EXISTS(SELECT 1 FROM public.account_device_sessions WHERE session_id=_session_id AND user_id=_user_id AND revoked_at IS NULL);
END $$;
CREATE OR REPLACE FUNCTION public.check_account_device_request() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE sid text:=auth.jwt()->>'session_id'; ua text; BEGIN
IF auth.role()='authenticated' AND sid IS NOT NULL THEN
 ua:=coalesce(current_setting('request.headers',true)::jsonb->>'user-agent','');
 IF NOT public.register_account_device_session(auth.uid(),sid::uuid,ua) THEN RAISE EXCEPTION 'Session replaced by a newer sign-in. Sign in again.' USING ERRCODE='42501'; END IF;
END IF;
END $$;
NOTIFY pgrst,'reload schema';