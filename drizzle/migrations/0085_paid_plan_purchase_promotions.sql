CREATE TABLE public.purchase_promotions (
 code text PRIMARY KEY,
 discount_pct numeric NOT NULL CHECK (discount_pct > 0 AND discount_pct < 100),
 first_purchase_only boolean NOT NULL DEFAULT false,
 starts_at timestamptz NOT NULL,
 ends_at timestamptz,
 active boolean NOT NULL DEFAULT true
);
GRANT ALL ON public.purchase_promotions TO service_role;
ALTER TABLE public.purchase_promotions ENABLE ROW LEVEL SECURITY;
CREATE POLICY purchase_promotions_service ON public.purchase_promotions FOR ALL TO service_role USING (true) WITH CHECK (true);
INSERT INTO public.purchase_promotions(code,discount_pct,first_purchase_only,starts_at,ends_at) VALUES
 ('FIRST30',30,true,'2026-12-06 06:56:00+00',null),
 ('CYBERMONDAY20',20,false,'2026-12-06 06:56:00+00','2026-12-13 06:56:00+00');
CREATE TABLE public.purchase_promo_claims (
 code text NOT NULL REFERENCES public.purchase_promotions(code),
 user_id uuid NOT NULL,
 order_id uuid NOT NULL REFERENCES public.payment_orders(id),
 claimed_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(code,user_id),
 UNIQUE(order_id)
);
GRANT ALL ON public.purchase_promo_claims TO service_role;
ALTER TABLE public.purchase_promo_claims ENABLE ROW LEVEL SECURITY;
CREATE POLICY purchase_promo_claims_service ON public.purchase_promo_claims FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE INDEX purchase_promo_claims_user_idx ON public.purchase_promo_claims(user_id);
CREATE INDEX payment_orders_paid_history_idx ON public.payment_orders(user_id,status,target_plan_id);
CREATE FUNCTION public.claim_purchase_promo(_order_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.payment_orders%ROWTYPE; p public.purchase_promotions%ROWTYPE; existing_order uuid;
BEGIN
 SELECT * INTO o FROM public.payment_orders WHERE id=_order_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
 IF o.promo_code IS NULL THEN RETURN; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(o.user_id::text,0));
 SELECT * INTO p FROM public.purchase_promotions WHERE code=o.promo_code;
 IF NOT FOUND OR o.target_plan_id NOT IN ('pro','elite','ultra','premium','vip') THEN RAISE EXCEPTION 'Invalid purchase offer'; END IF;
 SELECT order_id INTO existing_order FROM public.purchase_promo_claims WHERE code=o.promo_code AND user_id=o.user_id;
 IF existing_order = o.id THEN RETURN; END IF;
 IF existing_order IS NOT NULL THEN RAISE EXCEPTION 'This purchase offer has already been used'; END IF;
 IF NOT p.active OR o.created_at < p.starts_at OR (p.ends_at IS NOT NULL AND o.created_at >= p.ends_at) THEN RAISE EXCEPTION 'This purchase offer is not active'; END IF;
 IF p.first_purchase_only AND EXISTS(SELECT 1 FROM public.payment_orders WHERE user_id=o.user_id AND status='approved' AND target_plan_id IS NOT NULL AND id<>o.id) THEN RAISE EXCEPTION 'This offer is for your first paid plan purchase only'; END IF;
 INSERT INTO public.purchase_promo_claims(code,user_id,order_id) VALUES(o.promo_code,o.user_id,o.id);
END $$;
REVOKE ALL ON FUNCTION public.claim_purchase_promo(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_purchase_promo(uuid) TO service_role;