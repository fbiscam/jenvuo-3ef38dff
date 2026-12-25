CREATE INDEX IF NOT EXISTS admin_sent_emails_sender_created_idx ON public.admin_sent_emails (sent_by, created_at DESC);

CREATE OR REPLACE FUNCTION public.reserve_admin_email(
  p_id uuid, p_sender uuid, p_box text, p_to text, p_subject text, p_body text,
  p_contact_message_id uuid, p_limit integer
) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE used integer;
BEGIN
  IF p_sender IS NULL OR p_limit IS NULL OR p_limit < 1 THEN
    RAISE EXCEPTION 'A sender and a positive hourly limit are required';
  END IF;
  -- One sender at a time: concurrent sends cannot both pass the count.
  PERFORM pg_advisory_xact_lock(hashtextextended('admin_email:' || p_sender::text, 0));
  SELECT count(*) INTO used FROM public.admin_sent_emails
   WHERE sent_by = p_sender AND created_at > now() - interval '1 hour';
  IF used >= p_limit THEN RETURN false; END IF;
  INSERT INTO public.admin_sent_emails (id, sent_by, from_box, to_email, subject, body, status, contact_message_id)
  VALUES (p_id, p_sender, p_box, p_to, p_subject, p_body, 'sending', p_contact_message_id);
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.reserve_admin_email(uuid, uuid, text, text, text, text, uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_admin_email(uuid, uuid, text, text, text, text, uuid, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.service_status_daily_history()
 RETURNS TABLE(service text, checked_at timestamp with time zone, state text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
 SELECT s.service, date_trunc('day',s.checked_at AT TIME ZONE 'UTC') AT TIME ZONE 'UTC',
 CASE WHEN bool_or(s.state='unavailable') THEN 'unavailable'
      WHEN bool_or(s.state='degraded') THEN 'degraded'
      WHEN bool_or(s.state='operational') THEN 'operational'
      ELSE 'unknown' END
 FROM public.service_status_samples s
 WHERE s.checked_at >= now() - interval '90 days'
 GROUP BY s.service, date_trunc('day',s.checked_at AT TIME ZONE 'UTC')
 ORDER BY 2 DESC,1;
$function$;
REVOKE ALL ON FUNCTION public.service_status_daily_history() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.service_status_daily_history() TO anon, authenticated, service_role;