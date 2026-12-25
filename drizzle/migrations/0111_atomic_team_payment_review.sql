CREATE FUNCTION public.approve_reviewed_payment(_order_id uuid,_by text,_reviewed_hash text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE o public.payment_orders%ROWTYPE; BEGIN
IF auth.role() IS DISTINCT FROM 'service_role' OR _by NOT LIKE 'ops:%' THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
SELECT * INTO o FROM public.payment_orders WHERE id=_order_id FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
IF _reviewed_hash IS NULL OR btrim(_reviewed_hash)='' OR o.tx_hash IS DISTINCT FROM _reviewed_hash THEN RAISE EXCEPTION 'Transaction changed; review the payment again'; END IF;
RETURN public.approve_payment_order_atomic(_order_id,_by,NULL);
END; $$;
REVOKE ALL ON FUNCTION public.approve_reviewed_payment(uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.approve_reviewed_payment(uuid,text,text) TO service_role;