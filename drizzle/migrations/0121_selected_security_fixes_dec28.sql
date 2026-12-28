-- 1. Block checks must see blocks in both directions, whoever created them.
CREATE OR REPLACE FUNCTION public.community_block_between(_other uuid)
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
REVOKE EXECUTE ON FUNCTION public.community_block_between(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.community_block_between(uuid) TO authenticated, service_role;

CREATE INDEX IF NOT EXISTS community_blocks_blocked_blocker_idx ON public.community_blocks (blocked_id, blocker_id);

ALTER POLICY posts_read ON public.community_posts
USING (
  deleted_at IS NULL
  AND public.community_parent_visible(parent_post_id)
  AND NOT public.community_block_between(author_id)
);

ALTER POLICY community_media_read ON storage.objects TO authenticated USING (
 bucket_id='community-media' AND (
 (storage.foldername(name))[1]=auth.uid()::text OR EXISTS (
 SELECT 1 FROM public.community_posts p, LATERAL unnest(p.media_urls) u
 WHERE p.deleted_at IS NULL AND public.community_parent_visible(p.parent_post_id)
 AND (storage.foldername(objects.name))[1]=p.author_id::text
 AND (u=objects.name OR u='/community-media/'||objects.name OR u LIKE '%/community-media/'||objects.name)
 AND NOT public.community_block_between(p.author_id)
 ))
);

-- 2. Remembered devices are created and refreshed only by the server after the second step.
DROP POLICY IF EXISTS "own trusted devices insert" ON public.trusted_devices;
DROP POLICY IF EXISTS "own trusted devices update" ON public.trusted_devices;
REVOKE ALL ON public.trusted_devices FROM anon;
REVOKE INSERT, UPDATE ON public.trusted_devices FROM authenticated;
GRANT ALL ON public.trusted_devices TO service_role;

-- 3. WhatsApp link rows (number + verification code) are server-only.
DROP POLICY IF EXISTS "Users can manage their own whatsapp link" ON public.whatsapp_alert_links;
REVOKE ALL ON public.whatsapp_alert_links FROM anon, authenticated;
GRANT ALL ON public.whatsapp_alert_links TO service_role;
CREATE POLICY "service role only" ON public.whatsapp_alert_links FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);