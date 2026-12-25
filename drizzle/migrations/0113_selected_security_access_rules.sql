CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF auth.role() = 'service_role' OR (session_user IN ('postgres','supabase_admin') AND coalesce(current_setting('role',true),'none') IN ('none','postgres','supabase_admin','service_role')) THEN
  RETURN EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role);
 END IF;
 IF auth.uid() IS NULL OR _user_id IS DISTINCT FROM auth.uid() THEN RETURN false; END IF;
 RETURN EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role);
END $$;

REVOKE UPDATE ON public.extension_api_keys FROM authenticated, anon;
GRANT UPDATE(name,revoked_at) ON public.extension_api_keys TO authenticated;
CREATE OR REPLACE FUNCTION public.guard_api_key_usage() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' AND current_user NOT IN ('postgres','supabase_admin','service_role') THEN
  IF TG_OP='INSERT' THEN NEW.tokens_used:=0;
  ELSIF NEW.tokens_used IS DISTINCT FROM OLD.tokens_used THEN RAISE EXCEPTION 'API usage is service managed' USING ERRCODE='42501'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER api_key_usage_guard BEFORE INSERT OR UPDATE ON public.extension_api_keys FOR EACH ROW EXECUTE FUNCTION public.guard_api_key_usage();

CREATE OR REPLACE FUNCTION public.guard_shared_chat_date() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF TG_OP='INSERT' THEN NEW.created_at:=statement_timestamp(); ELSE NEW.created_at:=OLD.created_at; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER shared_chat_date_guard BEFORE INSERT OR UPDATE ON public.shared_chat_links FOR EACH ROW EXECUTE FUNCTION public.guard_shared_chat_date();

REVOKE INSERT ON public.founding_applications FROM anon, authenticated;
DROP POLICY IF EXISTS "Anyone can apply" ON public.founding_applications;
CREATE OR REPLACE FUNCTION public.id_actions_locked(_user_id uuid) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE _status text; _doc text; _email text; _has boolean:=false;
BEGIN
 IF _user_id IS NULL THEN RETURN true; END IF;
 IF auth.uid() IS NOT NULL AND auth.uid() IS DISTINCT FROM _user_id THEN RETURN true; END IF;
 IF EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role='admin') THEN RETURN false; END IF;
 SELECT a.status,a.document_status,true INTO _status,_doc,_has FROM public.founding_applications a
 WHERE a.user_id=_user_id AND lower(a.status) IN ('approved','active','graduated','verified') ORDER BY a.created_at DESC LIMIT 1;
 IF NOT coalesce(_has,false) THEN
  SELECT email INTO _email FROM auth.users WHERE id=_user_id AND email_confirmed_at IS NOT NULL
  AND (raw_app_meta_data->>'provider' IN ('email','google') OR raw_app_meta_data->'providers' ?| ARRAY['email','google']);
  IF _email IS NOT NULL THEN
   SELECT a.status,a.document_status,true INTO _status,_doc,_has FROM public.founding_applications a
   WHERE a.user_id IS NULL AND lower(a.email)=lower(_email) AND lower(a.status) IN ('approved','active','graduated','verified') ORDER BY a.created_at DESC LIMIT 1;
  END IF;
 END IF;
 IF NOT coalesce(_has,false) THEN RETURN false; END IF;
 RETURN lower(coalesce(_doc,''))<>'verified';
END $$;

DROP POLICY IF EXISTS cp_admin_all ON public.community_profiles;
CREATE POLICY cp_admin_update ON public.community_profiles FOR UPDATE TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE POLICY cp_admin_delete ON public.community_profiles FOR DELETE TO authenticated USING(public.has_role(auth.uid(),'admin'));

ALTER POLICY community_media_read ON storage.objects TO authenticated USING (
 bucket_id='community-media' AND (
 (storage.foldername(name))[1]=auth.uid()::text OR EXISTS (
 SELECT 1 FROM public.community_posts p, LATERAL unnest(p.media_urls) u
 WHERE p.deleted_at IS NULL AND public.community_parent_visible(p.parent_post_id)
 AND (storage.foldername(objects.name))[1]=p.author_id::text
 AND (u=objects.name OR u='/community-media/'||objects.name OR u LIKE '%/community-media/'||objects.name)
 AND NOT EXISTS(SELECT 1 FROM public.community_blocks b WHERE (b.blocker_id=auth.uid() AND b.blocked_id=p.author_id) OR (b.blocker_id=p.author_id AND b.blocked_id=auth.uid()))
 ))
);