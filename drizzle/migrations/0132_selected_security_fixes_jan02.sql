CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM public, anon;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

-- 1. Block check used only by access rules; not reachable through the Data API.
CREATE OR REPLACE FUNCTION private.community_block_between(_other uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.community_blocks b
    WHERE (b.blocker_id = auth.uid() AND b.blocked_id = _other)
       OR (b.blocker_id = _other AND b.blocked_id = auth.uid())
  );
$$;
REVOKE EXECUTE ON FUNCTION private.community_block_between(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION private.community_block_between(uuid) TO authenticated, service_role;

-- 2. A reply is visible only when its parent is live and its author is not blocked either way.
CREATE OR REPLACE FUNCTION private.community_parent_visible(_parent uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT _parent IS NULL
    OR EXISTS (
      SELECT 1 FROM public.community_posts p
      WHERE p.id = _parent AND p.deleted_at IS NULL
        AND NOT private.community_block_between(p.author_id)
    );
$$;
REVOKE EXECUTE ON FUNCTION private.community_parent_visible(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION private.community_parent_visible(uuid) TO authenticated, service_role;

ALTER POLICY posts_read ON public.community_posts
USING (
  deleted_at IS NULL
  AND private.community_parent_visible(parent_post_id)
  AND NOT private.community_block_between(author_id)
);

ALTER POLICY community_media_read ON storage.objects TO authenticated USING (
 bucket_id='community-media' AND (
 (storage.foldername(name))[1]=auth.uid()::text OR EXISTS (
 SELECT 1 FROM public.community_posts p, LATERAL unnest(p.media_urls) u
 WHERE p.deleted_at IS NULL AND private.community_parent_visible(p.parent_post_id)
 AND (storage.foldername(objects.name))[1]=p.author_id::text
 AND (u=objects.name OR u='/community-media/'||objects.name OR u LIKE '%/community-media/'||objects.name)
 AND NOT private.community_block_between(p.author_id)
 ))
);

REVOKE EXECUTE ON FUNCTION public.community_block_between(uuid) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.community_parent_visible(uuid) FROM public, anon, authenticated;
COMMENT ON FUNCTION public.community_block_between(uuid) IS 'DEPRECATED: replaced by private.community_block_between';
COMMENT ON FUNCTION public.community_parent_visible(uuid) IS 'DEPRECATED: replaced by private.community_parent_visible';

-- 3. New reports always start open and unresolved.
ALTER POLICY reports_insert_own ON public.community_reports
WITH CHECK (
  reporter_id = auth.uid()
  AND resolver_id IS NULL
  AND resolved_at IS NULL
  AND status = 'open'
);

-- 4. Reply counts follow removals, restores, moves and deletes.
CREATE OR REPLACE FUNCTION public.community_posts_sync_reply_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _id uuid;
BEGIN
  FOREACH _id IN ARRAY ARRAY[OLD.parent_post_id, CASE WHEN TG_OP = 'UPDATE' THEN NEW.parent_post_id END] LOOP
    IF _id IS NOT NULL THEN
      UPDATE public.community_posts p
         SET reply_count = (SELECT count(*) FROM public.community_posts c WHERE c.parent_post_id = _id AND c.deleted_at IS NULL)
       WHERE p.id = _id;
    END IF;
  END LOOP;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.community_posts_sync_reply_count() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS trg_cposts_sync_reply_count_update ON public.community_posts;
CREATE TRIGGER trg_cposts_sync_reply_count_update
AFTER UPDATE OF deleted_at, parent_post_id ON public.community_posts
FOR EACH ROW EXECUTE FUNCTION public.community_posts_sync_reply_count();

DROP TRIGGER IF EXISTS trg_cposts_sync_reply_count_delete ON public.community_posts;
CREATE TRIGGER trg_cposts_sync_reply_count_delete
AFTER DELETE ON public.community_posts
FOR EACH ROW EXECUTE FUNCTION public.community_posts_sync_reply_count();

UPDATE public.community_posts p
   SET reply_count = (SELECT count(*) FROM public.community_posts c WHERE c.parent_post_id = p.id AND c.deleted_at IS NULL)
 WHERE p.reply_count <> (SELECT count(*) FROM public.community_posts c WHERE c.parent_post_id = p.id AND c.deleted_at IS NULL);

-- 5. Credit details need a completed second sign-in step.
CREATE TABLE IF NOT EXISTS public.trusted_device_sessions (
  session_id uuid PRIMARY KEY,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS trusted_device_sessions_user_idx ON public.trusted_device_sessions (user_id);
REVOKE ALL ON public.trusted_device_sessions FROM anon, authenticated;
GRANT ALL ON public.trusted_device_sessions TO service_role;
ALTER TABLE public.trusted_device_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service role only" ON public.trusted_device_sessions FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

-- Database copy of secondStepOwed (src/lib/two-factor.ts).
CREATE OR REPLACE FUNCTION private.second_step_done()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  WITH s AS (
    SELECT auth.uid() AS uid,
           coalesce(auth.jwt()->>'aal','') = 'aal2' AS aal2,
           nullif(auth.jwt()->>'session_id','') AS sid,
           coalesce((
             SELECT bool_or(CASE WHEN jsonb_typeof(m) = 'string' THEN m #>> '{}' ELSE m->>'method' END = 'otp')
             FROM jsonb_array_elements(CASE WHEN jsonb_typeof(auth.jwt()->'amr') = 'array' THEN auth.jwt()->'amr' ELSE '[]'::jsonb END) m
           ), false) AS otp
  ), f AS (
    SELECT s.*,
      EXISTS (SELECT 1 FROM auth.mfa_factors x WHERE x.user_id = s.uid AND x.status::text = 'verified') AS auth_on,
      EXISTS (SELECT 1 FROM public.account_email_2fa e WHERE e.user_id = s.uid) AS email_on,
      EXISTS (SELECT 1 FROM public.email_2fa_sessions e WHERE e.user_id = s.uid AND e.session_id::text = s.sid) AS email_ok,
      EXISTS (SELECT 1 FROM public.trusted_device_sessions t WHERE t.user_id = s.uid AND t.session_id::text = s.sid) AS trusted,
      -- Sessions opened on a remembered device before this rule existed keep working for two weeks.
      (now() < timestamptz '2027-01-16 00:00:00+00'
        AND EXISTS (SELECT 1 FROM public.trusted_devices d WHERE d.user_id = s.uid AND d.expires_at > now())
        AND EXISTS (SELECT 1 FROM auth.sessions a WHERE a.id::text = s.sid AND a.user_id = s.uid AND a.created_at < timestamptz '2027-01-02 07:00:00+00')
      ) AS earlier
    FROM s
  )
  SELECT f.uid IS NOT NULL AND CASE
    WHEN f.aal2 THEN true
    WHEN f.email_on AND f.email_ok AND NOT f.otp THEN true
    WHEN f.email_on AND NOT f.email_ok AND NOT f.otp THEN false
    ELSE (NOT f.auth_on) OR f.trusted OR f.earlier
  END
  FROM f;
$$;
REVOKE EXECUTE ON FUNCTION private.second_step_done() FROM public, anon;
GRANT EXECUTE ON FUNCTION private.second_step_done() TO authenticated, service_role;

CREATE POLICY "Second step required" ON public.credit_balances AS RESTRICTIVE FOR SELECT TO authenticated USING ((SELECT private.second_step_done()));
CREATE POLICY "Second step required" ON public.credit_ledger AS RESTRICTIVE FOR SELECT TO authenticated USING ((SELECT private.second_step_done()));
CREATE POLICY "Second step required" ON public.promo_redemptions AS RESTRICTIVE FOR SELECT TO authenticated USING ((SELECT private.second_step_done()));