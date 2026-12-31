CREATE TABLE public.mt5_copier_claims(license_id uuid NOT NULL REFERENCES public.mt5_licenses(id) ON DELETE CASCADE, signal_id text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(license_id,signal_id));
GRANT ALL ON public.mt5_copier_claims TO service_role;
ALTER TABLE public.mt5_copier_claims ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.bind_terminal_receiver(_key text,_ip text,_account text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE l mt5_licenses%rowtype; n integer; BEGIN
 IF _account !~ '^\d{3,15}$' OR _key !~ '^JENV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$' THEN RETURN NULL; END IF;
 SELECT * INTO l FROM mt5_licenses WHERE license_key=_key AND revoked_at IS NULL FOR UPDATE;
 IF NOT FOUND OR split_part(COALESCE(l.mt5_account,''),'#',1) !~ '[.:]' OR split_part(l.mt5_account,'#',1)::inet<>_ip::inet THEN RETURN NULL; END IF;
 IF split_part(l.mt5_account,'#',2)<>'' AND split_part(l.mt5_account,'#',2)<>_account THEN RETURN NULL; END IF;
 IF NOT EXISTS(SELECT 1 FROM user_subscriptions WHERE user_id=l.user_id AND plan_id='ultra' AND status='active' AND is_trial IS NOT TRUE AND current_period_end>now()) THEN RETURN NULL; END IF;
 SELECT count(*) INTO n FROM mt5_licenses WHERE user_id=l.user_id AND revoked_at IS NULL AND split_part(COALESCE(mt5_account,''),'#',1) ~ '[.:]' AND (created_at,id)<=(l.created_at,l.id);
 IF n>2 THEN RETURN NULL; END IF;
 IF split_part(l.mt5_account,'#',2)='' OR l.last_validated_at IS NULL OR l.last_validated_at<now()-interval '5 minutes' THEN
 UPDATE mt5_licenses SET mt5_account=host(_ip::inet)||'#'||_account,last_validated_at=now() WHERE id=l.id;
 END IF;
 RETURN jsonb_build_object('id',l.id,'user_id',l.user_id,'account',_account);
 END $$;