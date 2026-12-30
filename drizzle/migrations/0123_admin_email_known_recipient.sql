CREATE OR REPLACE FUNCTION public.admin_email_recipient_known(_email text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT _email IS NOT NULL AND length(btrim(_email)) > 0 AND (
    EXISTS (SELECT 1 FROM auth.users u WHERE lower(u.email::text) = lower(btrim(_email)))
    OR EXISTS (SELECT 1 FROM public.contact_messages c WHERE lower(c.email::text) = lower(btrim(_email)))
    OR EXISTS (SELECT 1 FROM public.chat_sessions s WHERE lower(s.guest_email::text) = lower(btrim(_email)))
    OR EXISTS (SELECT 1 FROM public.founding_applications f WHERE lower(f.email::text) = lower(btrim(_email)))
    OR EXISTS (SELECT 1 FROM public.newsletter_subscribers n WHERE lower(n.email::text) = lower(btrim(_email)))
    OR EXISTS (SELECT 1 FROM public.payment_orders p WHERE lower(p.email::text) = lower(btrim(_email)))
  );
$$;

REVOKE ALL ON FUNCTION public.admin_email_recipient_known(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_email_recipient_known(text) TO service_role;