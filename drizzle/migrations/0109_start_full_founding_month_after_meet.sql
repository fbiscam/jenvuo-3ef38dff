CREATE OR REPLACE FUNCTION public.complete_founding_meet(_application_id uuid,_reviewer uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE a public.founding_applications%ROWTYPE; BEGIN
IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
SELECT * INTO a FROM public.founding_applications WHERE id=_application_id FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Application not found'; END IF;
IF a.document_status='verified' THEN RETURN false; END IF;
IF NOT a.meet_required OR a.status<>'approved' OR a.document_status<>'pending' OR a.id_reviewed_at IS NULL OR a.meet_whatsapp_submitted_at IS NULL OR a.meet_whatsapp_number IS NULL OR a.user_id IS NULL OR _reviewer IS NULL THEN RAISE EXCEPTION 'Approved member, ID review and WhatsApp submission required'; END IF;
UPDATE public.founding_applications SET meet_completed_at=now(),meet_completed_by=_reviewer,document_status='verified',documents_verified_at=now(),updated_at=now() WHERE id=a.id;
PERFORM public.fund_founding_application_atomic(a.id,a.user_id);
UPDATE public.user_subscriptions SET plan_id='ultra',status='active',current_period_start=now(),current_period_end=now()+interval '30 days',billing_interval='monthly',trial_ends_at=now()+interval '30 days',bot_included=false,updated_at=now() WHERE user_id=a.user_id AND is_trial;
IF FOUND THEN UPDATE public.profiles SET plan='ultra',updated_at=now() WHERE id=a.user_id; END IF;
RETURN true; END $$;
REVOKE ALL ON FUNCTION public.complete_founding_meet(uuid,uuid) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.complete_founding_meet(uuid,uuid) TO service_role;