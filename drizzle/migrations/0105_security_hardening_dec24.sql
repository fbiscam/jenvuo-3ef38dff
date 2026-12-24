-- 1. Sent-email log is written only by the server after a send.
DROP POLICY IF EXISTS "Admins insert sent emails" ON public.admin_sent_emails;
REVOKE INSERT, UPDATE, DELETE ON public.admin_sent_emails FROM anon, authenticated;

-- 2. Applicants cannot pre-set server-owned Founding dates.
DROP POLICY IF EXISTS "Anyone can apply" ON public.founding_applications;
CREATE POLICY "Anyone can apply" ON public.founding_applications
FOR INSERT TO anon, authenticated
WITH CHECK (
  (length(TRIM(BOTH FROM COALESCE(full_name, ''::text))) > 0)
  AND (length(TRIM(BOTH FROM COALESCE(email, ''::text))) > 0)
  AND (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text)
  AND (status = 'pending'::text)
  AND ((document_status IS NULL) OR (document_status = 'not_submitted'::text))
  AND (approved_at IS NULL)
  AND (first_profit_at IS NULL)
  AND (founding_started_at IS NULL)
  AND (documents_verified_at IS NULL)
  AND (documents_submitted_at IS NULL)
  AND (COALESCE(referral_rewarded, false) = false)
  AND ((admin_notes IS NULL) OR (admin_notes = ''::text))
  AND ((user_id IS NULL) OR (user_id = (select auth.uid())))
);

-- 3. created_at is always the database clock for browser-key callers.
CREATE OR REPLACE FUNCTION public.pin_row_created_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF coalesce(auth.role(), '') IN ('anon', 'authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.created_at := now();
    ELSE
      NEW.created_at := OLD.created_at;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cposts_pin_created_at ON public.community_posts;
CREATE TRIGGER trg_cposts_pin_created_at BEFORE INSERT OR UPDATE ON public.community_posts
FOR EACH ROW EXECUTE FUNCTION public.pin_row_created_at();

DROP TRIGGER IF EXISTS trg_contact_messages_pin_created_at ON public.contact_messages;
CREATE TRIGGER trg_contact_messages_pin_created_at BEFORE INSERT OR UPDATE ON public.contact_messages
FOR EACH ROW EXECUTE FUNCTION public.pin_row_created_at();

-- 4. Replies to a removed post are hidden like the post itself.
CREATE OR REPLACE FUNCTION public.community_parent_visible(_parent uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT _parent IS NULL
    OR EXISTS (SELECT 1 FROM public.community_posts p WHERE p.id = _parent AND p.deleted_at IS NULL);
$$;
REVOKE EXECUTE ON FUNCTION public.community_parent_visible(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.community_parent_visible(uuid) TO authenticated, service_role;

ALTER POLICY posts_read ON public.community_posts
USING (
  (deleted_at IS NULL)
  AND public.community_parent_visible(parent_post_id)
  AND (NOT (EXISTS (SELECT 1 FROM public.community_blocks b
    WHERE ((b.blocker_id = auth.uid()) AND (b.blocked_id = community_posts.author_id)))))
  AND (NOT (EXISTS (SELECT 1 FROM public.community_blocks b
    WHERE ((b.blocker_id = community_posts.author_id) AND (b.blocked_id = auth.uid())))))
);

-- 5. A disabled lead-tool profile never passes a role check.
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

  -- A disabled profile loses every role until it is re-enabled.
  IF EXISTS (SELECT 1 FROM public.lg_profiles WHERE user_id = _user_id AND is_disabled) THEN
    RETURN FALSE;
  END IF;

  -- Roles are bound to an account id only. An email address is never proof of
  -- a role: whoever registers a listed address would otherwise inherit it.
  RETURN EXISTS (SELECT 1 FROM public.lg_user_roles WHERE user_id = _user_id AND role = _role);
END;
$function$;