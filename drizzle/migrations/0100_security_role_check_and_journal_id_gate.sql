CREATE OR REPLACE FUNCTION public.has_lg_role(_user_id uuid, _role lg_role)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _caller uuid := auth.uid();
  -- Inside a SECURITY DEFINER function current_user is the owner, so trust is
  -- decided from the request's own role and the real session user instead.
  _trusted boolean := coalesce(auth.role(), '') = 'service_role'
    OR (_caller IS NULL AND coalesce(auth.role(), '') = '' AND session_user IN ('postgres', 'supabase_admin'));
BEGIN
  IF NOT _trusted THEN
    IF _caller IS NULL OR _user_id IS DISTINCT FROM _caller THEN
      RETURN FALSE;
    END IF;
  END IF;

  RETURN EXISTS (SELECT 1 FROM public.lg_user_roles WHERE user_id = _user_id AND role = _role)
      OR EXISTS (
        SELECT 1 FROM public.lg_role_grants g
        JOIN auth.users u ON lower(u.email) = lower(g.email)
        WHERE u.id = _user_id AND g.role = _role
      );
END;
$function$;

CREATE OR REPLACE FUNCTION public.id_actions_locked(_user_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _status text; _doc text; _email text; _has boolean := false;
BEGIN
  IF _user_id IS NULL THEN RETURN TRUE; END IF;
  IF auth.uid() IS NOT NULL AND auth.uid() IS DISTINCT FROM _user_id THEN RETURN TRUE; END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = 'admin') THEN RETURN FALSE; END IF;

  SELECT a.status, a.document_status, true INTO _status, _doc, _has
    FROM public.founding_applications a
   WHERE a.user_id = _user_id
   ORDER BY a.created_at DESC LIMIT 1;

  IF NOT coalesce(_has, false) THEN
    SELECT email INTO _email FROM auth.users WHERE id = _user_id;
    IF _email IS NOT NULL THEN
      SELECT a.status, a.document_status, true INTO _status, _doc, _has
        FROM public.founding_applications a
       WHERE lower(a.email) = lower(_email)
         AND lower(a.status) IN ('approved', 'active', 'graduated', 'verified')
       ORDER BY a.created_at DESC LIMIT 1;
    END IF;
  END IF;

  IF NOT coalesce(_has, false) THEN RETURN FALSE; END IF;
  IF lower(coalesce(_status, '')) NOT IN ('approved', 'active', 'graduated', 'verified') THEN RETURN FALSE; END IF;
  RETURN lower(coalesce(_doc, '')) <> 'verified';
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.id_actions_locked(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.id_actions_locked(uuid) TO authenticated, service_role;

ALTER POLICY trade_journal_insert_paid ON public.trade_journal
  WITH CHECK ((auth.uid() = user_id) AND user_has_plan_feature(auth.uid(), 'feature_journal'::text) AND NOT (SELECT public.id_actions_locked((SELECT auth.uid()))));

ALTER POLICY trade_journal_update_paid ON public.trade_journal
  USING ((auth.uid() = user_id) AND user_has_plan_feature(auth.uid(), 'feature_journal'::text))
  WITH CHECK ((auth.uid() = user_id) AND user_has_plan_feature(auth.uid(), 'feature_journal'::text) AND NOT (SELECT public.id_actions_locked((SELECT auth.uid()))));