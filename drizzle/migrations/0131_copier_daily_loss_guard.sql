CREATE TABLE public.copier_daily_guard (
 license_id uuid NOT NULL REFERENCES public.mt5_licenses(id) ON DELETE CASCADE,
 mt5_account text NOT NULL,
 day date NOT NULL,
 start_balance numeric NOT NULL CHECK(start_balance>0),
 equity numeric NOT NULL,
 locked boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(license_id,mt5_account,day)
);
GRANT ALL ON public.copier_daily_guard TO service_role;
ALTER TABLE public.copier_daily_guard ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.record_copier_daily_guard(_license uuid,_account text,_start numeric,_equity numeric,_locked boolean DEFAULT false) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE d date := (now() AT TIME ZONE 'UTC')::date; r copier_daily_guard%rowtype;
BEGIN
 IF _start IS NULL OR _start<=0 OR _start>1e12 OR _start::text IN ('NaN','Infinity','-Infinity') OR _equity IS NULL OR _equity::text IN ('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'Invalid daily guard values'; END IF;
 IF NOT EXISTS(SELECT 1 FROM mt5_licenses WHERE id=_license AND split_part(mt5_account,'#',2)=_account AND revoked_at IS NULL) THEN RAISE EXCEPTION 'Invalid account binding'; END IF;
 INSERT INTO copier_daily_guard(license_id,mt5_account,day,start_balance,equity,locked)
 VALUES(_license,_account,d,_start,_equity,COALESCE(_locked,false) OR _equity<=_start-round(_start*0.048,2))
 ON CONFLICT(license_id,mt5_account,day) DO UPDATE SET equity=EXCLUDED.equity,locked=copier_daily_guard.locked OR EXCLUDED.locked OR EXCLUDED.equity<=copier_daily_guard.start_balance-round(copier_daily_guard.start_balance*0.048,2),updated_at=now()
 RETURNING * INTO r;
 RETURN jsonb_build_object('start_balance',r.start_balance,'limit',round(r.start_balance*0.048,2),'locked',r.locked,'day',r.day);
END $$;
REVOKE EXECUTE ON FUNCTION public.record_copier_daily_guard(uuid,text,numeric,numeric,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.record_copier_daily_guard(uuid,text,numeric,numeric,boolean) TO service_role;