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

  -- Roles are bound to an account id only. An email address is never proof of
  -- a role: whoever registers a listed address would otherwise inherit it.
  RETURN EXISTS (SELECT 1 FROM public.lg_user_roles WHERE user_id = _user_id AND role = _role);
END;
$function$;

COMMENT ON TABLE public.lg_role_grants IS 'DEPRECATED: no longer read by has_lg_role. Leads roles are granted per account in lg_user_roles.';