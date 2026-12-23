CREATE TABLE public.image_credit_reservations(id uuid PRIMARY KEY,user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,reserved numeric NOT NULL CHECK(reserved>0),draws jsonb NOT NULL,status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','settled')),charged numeric,created_at timestamptz NOT NULL DEFAULT now());
CREATE UNIQUE INDEX image_one_pending_per_user ON public.image_credit_reservations(user_id) WHERE status='pending';
CREATE INDEX image_reservation_owner ON public.image_credit_reservations(user_id,created_at);
GRANT SELECT ON public.image_credit_reservations TO authenticated; GRANT ALL ON public.image_credit_reservations TO service_role;
ALTER TABLE public.image_credit_reservations ENABLE ROW LEVEL SECURITY;
CREATE POLICY image_reservation_read_own ON public.image_credit_reservations FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
CREATE FUNCTION public.reserve_image_credit(_user_id uuid,_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE remaining numeric:=0.67; take numeric; lot record; draws jsonb:='[]'; BEGIN
IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Not authorized'; END IF;
PERFORM 1 FROM public.credit_balances WHERE user_id=_user_id FOR UPDATE;
IF EXISTS(SELECT 1 FROM public.image_credit_reservations WHERE user_id=_user_id AND status='pending') THEN RAISE EXCEPTION 'IMAGE_ALREADY_PENDING'; END IF;
IF coalesce((SELECT sum(amount_remaining) FROM public.credit_lots WHERE user_id=_user_id AND expires_at>now()),0)<remaining THEN RAISE EXCEPTION 'INSUFFICIENT_IMAGE_RESERVE'; END IF;
FOR lot IN SELECT id,amount_remaining FROM public.credit_lots WHERE user_id=_user_id AND expires_at>now() AND amount_remaining>0 ORDER BY expires_at,granted_at,id FOR UPDATE LOOP
EXIT WHEN remaining<=0; take:=least(lot.amount_remaining,remaining);
UPDATE public.credit_lots SET amount_remaining=amount_remaining-take WHERE id=lot.id;
draws:=draws||jsonb_build_array(jsonb_build_object('id',lot.id,'amount',take));remaining:=remaining-take; END LOOP;
IF remaining>0 THEN RAISE EXCEPTION 'INSUFFICIENT_IMAGE_RESERVE'; END IF;
UPDATE public.credit_balances SET balance=balance-0.67,updated_at=now() WHERE user_id=_user_id;
INSERT INTO public.image_credit_reservations(id,user_id,reserved,draws) VALUES(_id,_user_id,0.67,draws); RETURN true; END $$;
CREATE FUNCTION public.settle_image_credit(_user_id uuid,_id uuid,_input integer,_output integer,_metadata jsonb) RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE r public.image_credit_reservations; cost numeric; remaining numeric; draw jsonb; take numeric; refund numeric; total_refund numeric:=0; balance_now numeric; BEGIN
IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Not authorized'; END IF;
PERFORM 1 FROM public.credit_balances WHERE user_id=_user_id FOR UPDATE;
SELECT * INTO r FROM public.image_credit_reservations WHERE id=_id AND user_id=_user_id FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'IMAGE_RESERVATION_MISSING'; END IF;
IF r.status='settled' THEN RETURN r.charged; END IF;
IF _input<0 OR _output<0 OR _input+_output<=0 THEN RAISE EXCEPTION 'INVALID_IMAGE_USAGE'; END IF;
cost:=round((_input::numeric+_output::numeric)*9.57/1000000,6);
IF cost>r.reserved THEN RAISE EXCEPTION 'IMAGE_USAGE_EXCEEDS_RESERVE'; END IF;
remaining:=cost;
FOR draw IN SELECT value FROM jsonb_array_elements(r.draws) LOOP
take:=least(remaining,(draw->>'amount')::numeric);remaining:=remaining-take;refund:=(draw->>'amount')::numeric-take;
UPDATE public.credit_lots SET amount_remaining=amount_remaining+refund WHERE id=(draw->>'id')::uuid AND user_id=_user_id AND expires_at>now();
IF FOUND THEN total_refund:=total_refund+refund; END IF;
END LOOP;
UPDATE public.credit_balances SET balance=balance+total_refund,updated_at=now() WHERE user_id=_user_id RETURNING balance INTO balance_now;
INSERT INTO public.credit_ledger(user_id,delta,reason,metadata,balance_after,model,stage,prompt_tokens,completion_tokens) VALUES(_user_id,-cost,'extension_api',coalesce(_metadata,'{}')||jsonb_build_object('request_id',_id,'action','image-generation','charge_usd',cost,'prompt_tokens',_input,'completion_tokens',_output,'total_tokens',_input+_output,'pricing_basis','actual_tokens','token_rate_usd_per_million',9.57),balance_now,_metadata->>'model','chat-image',_input,_output);
UPDATE public.image_credit_reservations SET status='settled',charged=cost WHERE id=_id; RETURN cost; END $$;
REVOKE ALL ON FUNCTION public.reserve_image_credit(uuid,uuid),public.settle_image_credit(uuid,uuid,integer,integer,jsonb) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_image_credit(uuid,uuid),public.settle_image_credit(uuid,uuid,integer,integer,jsonb) TO service_role;