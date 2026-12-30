CREATE OR REPLACE FUNCTION public.enforce_bot_ip_cap() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NEW.revoked_at IS NOT NULL OR NEW.mt5_account IS NULL OR NEW.mt5_account !~ '[.:]' THEN RETURN NEW; END IF;
 IF TG_OP = 'UPDATE' AND NEW.user_id = OLD.user_id AND OLD.revoked_at IS NULL AND OLD.mt5_account ~ '[.:]' THEN RETURN NEW; END IF;
 PERFORM id FROM public.profiles WHERE id = NEW.user_id FOR UPDATE;
 IF (SELECT count(*) FROM public.mt5_licenses WHERE user_id = NEW.user_id AND revoked_at IS NULL AND mt5_account ~ '[.:]' AND id <> NEW.id) >= 2 THEN
 RAISE EXCEPTION 'Maximum two active bot IPs per user' USING ERRCODE = '23514';
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.enforce_bot_ip_cap() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER enforce_bot_ip_cap BEFORE INSERT OR UPDATE ON public.mt5_licenses FOR EACH ROW EXECUTE FUNCTION public.enforce_bot_ip_cap();