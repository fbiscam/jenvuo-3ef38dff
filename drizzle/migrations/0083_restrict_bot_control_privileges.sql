REVOKE ALL ON public.bot_remote_settings, public.bot_license_controls FROM anon, authenticated;
GRANT SELECT, UPDATE ON public.bot_remote_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bot_license_controls TO authenticated;
GRANT ALL ON public.bot_remote_settings, public.bot_license_controls TO service_role;