ALTER TABLE public.terminal_entry_email_preferences ALTER COLUMN enabled SET DEFAULT true;
CREATE OR REPLACE FUNCTION public.claim_terminal_entry_email(_user_id uuid,_entry_at timestamptz) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Not authorized'; END IF;
IF NOT EXISTS(SELECT 1 FROM public.user_subscriptions s LEFT JOIN public.terminal_entry_email_preferences p ON p.user_id=s.user_id WHERE s.user_id=_user_id AND s.plan_id<>'free' AND s.status IN ('active','trialing') AND (CASE WHEN s.is_trial THEN s.trial_ends_at ELSE s.current_period_end END)>now() AND coalesce(p.enabled,true) AND coalesce(p.enabled_at,s.current_period_start,s.created_at)<=_entry_at+interval '30 minutes') THEN RETURN false; END IF;
INSERT INTO public.terminal_entry_email_deliveries(user_id,entry_at) VALUES(_user_id,_entry_at) ON CONFLICT(user_id,entry_at) DO UPDATE SET status='processing',lease_until=now()+interval '5 minutes',updated_at=now() WHERE terminal_entry_email_deliveries.status='failed' OR (terminal_entry_email_deliveries.status='processing' AND terminal_entry_email_deliveries.lease_until<now());
RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.claim_terminal_entry_email(uuid,timestamptz) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_terminal_entry_email(uuid,timestamptz) TO service_role;