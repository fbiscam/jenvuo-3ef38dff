ALTER TABLE public.founding_applications ADD COLUMN meet_required boolean NOT NULL DEFAULT true, ADD COLUMN id_reviewed_at timestamptz, ADD COLUMN meet_whatsapp_number text, ADD COLUMN meet_whatsapp_submitted_at timestamptz, ADD COLUMN meet_completed_at timestamptz, ADD COLUMN meet_completed_by uuid;
UPDATE public.founding_applications SET meet_required=false WHERE document_status='verified';
GRANT SELECT(meet_required,id_reviewed_at,meet_whatsapp_number,meet_whatsapp_submitted_at,meet_completed_at,meet_completed_by) ON public.founding_applications TO authenticated;
CREATE INDEX founding_meet_queue_idx ON public.founding_applications(meet_whatsapp_submitted_at,id) WHERE meet_required AND meet_completed_at IS NULL;
CREATE OR REPLACE FUNCTION public.guard_founding_meet() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF TG_OP='INSERT' THEN
 NEW.meet_required:=true; NEW.id_reviewed_at:=NULL; NEW.meet_whatsapp_number:=NULL; NEW.meet_whatsapp_submitted_at:=NULL; NEW.meet_completed_at:=NULL; NEW.meet_completed_by:=NULL;
ELSIF auth.role() IS DISTINCT FROM 'service_role' AND (NEW.meet_required IS DISTINCT FROM OLD.meet_required OR NEW.id_reviewed_at IS DISTINCT FROM OLD.id_reviewed_at OR NEW.meet_whatsapp_number IS DISTINCT FROM OLD.meet_whatsapp_number OR NEW.meet_whatsapp_submitted_at IS DISTINCT FROM OLD.meet_whatsapp_submitted_at OR NEW.meet_completed_at IS DISTINCT FROM OLD.meet_completed_at OR NEW.meet_completed_by IS DISTINCT FROM OLD.meet_completed_by) THEN RAISE EXCEPTION 'Team verification action required';
END IF;
IF TG_OP='UPDATE' AND NEW.meet_required IS DISTINCT FROM OLD.meet_required THEN RAISE EXCEPTION 'Meet requirement cannot be changed'; END IF;
IF NEW.meet_required AND NEW.document_status='verified' AND (NEW.id_reviewed_at IS NULL OR NEW.meet_whatsapp_submitted_at IS NULL OR NEW.meet_whatsapp_number IS NULL OR NEW.meet_completed_at IS NULL OR NEW.meet_completed_by IS NULL) THEN RAISE EXCEPTION 'Complete ID review and Meet first'; END IF;
IF NEW.meet_required AND NEW.document_status IN ('rejected','needs_info','not_submitted','received') THEN NEW.id_reviewed_at:=NULL; NEW.meet_whatsapp_number:=NULL; NEW.meet_whatsapp_submitted_at:=NULL; END IF;
RETURN NEW; END $$;
CREATE TRIGGER founding_meet_guard BEFORE INSERT OR UPDATE ON public.founding_applications FOR EACH ROW EXECUTE FUNCTION public.guard_founding_meet();
CREATE OR REPLACE FUNCTION public.complete_founding_meet(_application_id uuid,_reviewer uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE a public.founding_applications%ROWTYPE; BEGIN
IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
SELECT * INTO a FROM public.founding_applications WHERE id=_application_id FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Application not found'; END IF;
IF a.document_status='verified' THEN RETURN false; END IF;
IF NOT a.meet_required OR a.status<>'approved' OR a.document_status<>'pending' OR a.id_reviewed_at IS NULL OR a.meet_whatsapp_submitted_at IS NULL OR a.meet_whatsapp_number IS NULL OR a.user_id IS NULL OR _reviewer IS NULL THEN RAISE EXCEPTION 'Approved member, ID review and WhatsApp submission required'; END IF;
UPDATE public.founding_applications SET meet_completed_at=now(),meet_completed_by=_reviewer,document_status='verified',documents_verified_at=now(),updated_at=now() WHERE id=a.id;
PERFORM public.fund_founding_application_atomic(a.id,a.user_id);
RETURN true; END $$;
REVOKE ALL ON FUNCTION public.complete_founding_meet(uuid,uuid) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.complete_founding_meet(uuid,uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.reserve_image_credit(_user_id uuid,_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE remaining numeric:=0.67; take numeric; lot record; draws jsonb:='[]'; BEGIN
IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Not authorized'; END IF;
PERFORM 1 FROM public.credit_balances WHERE user_id=_user_id FOR UPDATE;
IF EXISTS(SELECT 1 FROM public.image_credit_reservations WHERE id=_id AND user_id=_user_id) THEN RETURN false; END IF;
IF coalesce((SELECT sum(amount_remaining) FROM public.credit_lots WHERE user_id=_user_id AND expires_at>now()),0)<remaining THEN RAISE EXCEPTION 'INSUFFICIENT_IMAGE_RESERVE'; END IF;
FOR lot IN SELECT id,amount_remaining FROM public.credit_lots WHERE user_id=_user_id AND expires_at>now() AND amount_remaining>0 ORDER BY expires_at,granted_at,id FOR UPDATE LOOP
EXIT WHEN remaining<=0; take:=least(lot.amount_remaining,remaining);
UPDATE public.credit_lots SET amount_remaining=amount_remaining-take WHERE id=lot.id;
draws:=draws||jsonb_build_array(jsonb_build_object('id',lot.id,'amount',take));remaining:=remaining-take; END LOOP;
IF remaining>0 THEN RAISE EXCEPTION 'INSUFFICIENT_IMAGE_RESERVE'; END IF;
UPDATE public.credit_balances SET balance=balance-0.67,updated_at=now() WHERE user_id=_user_id;
INSERT INTO public.image_credit_reservations(id,user_id,reserved,draws) VALUES(_id,_user_id,0.67,draws); RETURN true; END $$;