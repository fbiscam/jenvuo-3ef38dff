CREATE TABLE public.account_device_sessions (session_id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, device_kind text NOT NULL CHECK (device_kind IN ('desktop','mobile')), signed_in_at timestamptz NOT NULL, revoked_at timestamptz);
CREATE INDEX account_device_sessions_user_idx ON public.account_device_sessions(user_id,device_kind,signed_in_at DESC,session_id DESC);
GRANT ALL ON public.account_device_sessions TO service_role;
ALTER TABLE public.account_device_sessions ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.register_account_device_session(_user_id uuid,_session_id uuid,_user_agent text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE started timestamptz; ua text; kind text; BEGIN
IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
PERFORM pg_advisory_xact_lock(hashtextextended('device_sessions:'||_user_id::text,0));
SELECT created_at,coalesce(nullif(user_agent,''),_user_agent,'') INTO started,ua FROM auth.sessions WHERE id=_session_id AND user_id=_user_id AND (not_after IS NULL OR not_after>now());
IF NOT FOUND THEN RETURN false; END IF;
IF EXISTS(SELECT 1 FROM public.account_device_sessions WHERE session_id=_session_id AND revoked_at IS NOT NULL) THEN RETURN false; END IF;
kind:=CASE WHEN ua ~* 'iPhone|iPod' OR (ua ~* 'Android' AND ua ~* 'Mobile' AND ua !~* 'Tablet') THEN 'mobile' ELSE 'desktop' END;
INSERT INTO public.account_device_sessions(session_id,user_id,device_kind,signed_in_at) VALUES(_session_id,_user_id,kind,started) ON CONFLICT(session_id) DO NOTHING;
SELECT device_kind INTO kind FROM public.account_device_sessions WHERE session_id=_session_id AND user_id=_user_id;
UPDATE public.account_device_sessions SET revoked_at=now() WHERE session_id IN (
 SELECT d.session_id FROM public.account_device_sessions d JOIN auth.sessions s ON s.id=d.session_id AND s.user_id=d.user_id
 WHERE d.user_id=_user_id AND d.device_kind=kind AND d.revoked_at IS NULL AND (s.not_after IS NULL OR s.not_after>now())
 ORDER BY d.signed_in_at DESC,d.session_id DESC OFFSET (CASE WHEN kind='mobile' THEN 1 ELSE 2 END));
RETURN EXISTS(SELECT 1 FROM public.account_device_sessions WHERE session_id=_session_id AND user_id=_user_id AND revoked_at IS NULL);
END $$;
REVOKE ALL ON FUNCTION public.register_account_device_session(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.register_account_device_session(uuid,uuid,text) TO service_role;
CREATE FUNCTION public.check_account_device_request() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE sid text:=auth.jwt()->>'session_id'; BEGIN
IF auth.role()='authenticated' AND sid IS NOT NULL AND EXISTS(SELECT 1 FROM public.account_device_sessions WHERE session_id::text=sid AND user_id=auth.uid() AND revoked_at IS NOT NULL) THEN RAISE EXCEPTION 'Session replaced by a newer sign-in. Sign in again.' USING ERRCODE='42501'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.check_account_device_request() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_account_device_request() TO anon,authenticated,service_role;
ALTER ROLE authenticator SET pgrst.db_pre_request='public.check_account_device_request';
NOTIFY pgrst,'reload config';