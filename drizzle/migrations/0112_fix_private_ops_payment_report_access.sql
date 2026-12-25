ALTER VIEW public.ops_account_payments SET (security_invoker = false);
REVOKE ALL ON public.ops_account_payments FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.ops_account_payments TO service_role;