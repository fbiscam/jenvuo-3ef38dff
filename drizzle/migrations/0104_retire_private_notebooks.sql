COMMENT ON TABLE public.notebooks IS 'DEPRECATED: notebooks removed by owner request on 2026-12-24; retained for deployed-client compatibility only';
COMMENT ON TABLE public.notebook_sources IS 'DEPRECATED: notebook sources removed by owner request on 2026-12-24; retained for deployed-client compatibility only';
COMMENT ON COLUMN public.playground_conversations.notebook_id IS 'DEPRECATED: notebook feature removed; no new notebook conversations';
REVOKE ALL ON public.notebooks, public.notebook_sources FROM anon, authenticated;