CREATE TABLE public.terminal_entry_email_preferences (user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE, enabled boolean NOT NULL DEFAULT false, enabled_at timestamptz, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE ON public.terminal_entry_email_preferences TO authenticated;
GRANT ALL ON public.terminal_entry_email_preferences TO service_role;
ALTER TABLE public.terminal_entry_email_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY terminal_email_read ON public.terminal_entry_email_preferences FOR SELECT TO authenticated USING (user_id=(select auth.uid()));
CREATE POLICY terminal_email_insert ON public.terminal_entry_email_preferences FOR INSERT TO authenticated WITH CHECK (user_id=(select auth.uid()));
CREATE POLICY terminal_email_update ON public.terminal_entry_email_preferences FOR UPDATE TO authenticated USING (user_id=(select auth.uid())) WITH CHECK (user_id=(select auth.uid()));
CREATE INDEX terminal_email_enabled_idx ON public.terminal_entry_email_preferences(user_id) WHERE enabled;
CREATE TABLE public.terminal_entry_email_deliveries (user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, entry_at timestamptz NOT NULL, status text NOT NULL DEFAULT 'processing' CHECK(status IN ('processing','sent','suppressed','failed')), lease_until timestamptz NOT NULL DEFAULT now()+interval '5 minutes', updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,entry_at));
GRANT ALL ON public.terminal_entry_email_deliveries TO service_role;
ALTER TABLE public.terminal_entry_email_deliveries ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.claim_terminal_entry_email(_user_id uuid,_entry_at timestamptz) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Not authorized'; END IF;
IF NOT EXISTS(SELECT 1 FROM public.terminal_entry_email_preferences WHERE user_id=_user_id AND enabled AND enabled_at<=_entry_at+interval '15 minutes') THEN RETURN false; END IF;
INSERT INTO public.terminal_entry_email_deliveries(user_id,entry_at) VALUES(_user_id,_entry_at) ON CONFLICT(user_id,entry_at) DO UPDATE SET status='processing',lease_until=now()+interval '5 minutes',updated_at=now() WHERE terminal_entry_email_deliveries.status='failed' OR (terminal_entry_email_deliveries.status='processing' AND terminal_entry_email_deliveries.lease_until<now());
RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.claim_terminal_entry_email(uuid,timestamptz) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_terminal_entry_email(uuid,timestamptz) TO service_role;