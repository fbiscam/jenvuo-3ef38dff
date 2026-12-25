CREATE VIEW public.ops_account_payments WITH (security_invoker = true) AS
SELECT p.id AS user_id, u.email, p.full_name, p.created_at, s.plan_id, s.status AS subscription_status, s.is_trial, CASE WHEN s.is_trial THEN s.trial_ends_at ELSE s.current_period_end END AS plan_ends_at,
CASE WHEN s.plan_id IS NOT NULL AND s.plan_id <> 'free' AND s.status IN ('active','trialing') AND (CASE WHEN s.is_trial THEN s.trial_ends_at ELSE s.current_period_end END) > now() THEN CASE WHEN s.is_trial THEN 'trial' ELSE 'active' END WHEN (s.plan_id <> 'free' AND (CASE WHEN s.is_trial THEN s.trial_ends_at ELSE s.current_period_end END) <= now()) OR s.lapsed_plan_id IS NOT NULL THEN 'expired' ELSE 'no_plan' END AS access_status,
coalesce(o.approved_orders,0) AS approved_orders, coalesce(o.paid_total,0) AS paid_total, o.last_paid_at, coalesce(o.pending_orders,0) AS pending_orders,
CASE WHEN coalesce(o.pending_orders,0)>0 THEN 'pending' WHEN coalesce(o.approved_orders,0)>0 THEN 'paid' ELSE 'unpaid' END AS payment_status
FROM public.profiles p JOIN auth.users u ON u.id=p.id LEFT JOIN public.user_subscriptions s ON s.user_id=p.id
LEFT JOIN LATERAL (SELECT count(*) FILTER (WHERE status='approved') AS approved_orders, sum(pay_amount_usd) FILTER (WHERE status='approved') AS paid_total, max(decided_at) FILTER (WHERE status='approved') AS last_paid_at, count(*) FILTER (WHERE status IN ('pending','verifying','needs_review')) AS pending_orders FROM public.payment_orders WHERE user_id=p.id) o ON true;
REVOKE ALL ON public.ops_account_payments FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.ops_account_payments TO service_role;
CREATE FUNCTION public.ops_payment_totals() RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
SELECT jsonb_build_object('accounts',count(*),'paid_accounts',count(*) FILTER (WHERE approved_orders>0),'unpaid_accounts',count(*) FILTER (WHERE approved_orders=0),'pending_accounts',count(*) FILTER (WHERE pending_orders>0),'active_plans',count(*) FILTER (WHERE access_status='active'),'trial_plans',count(*) FILTER (WHERE access_status='trial'),'expired_plans',count(*) FILTER (WHERE access_status='expired'),'approved_revenue',coalesce(sum(paid_total),0)) FROM public.ops_account_payments;
$$;
REVOKE ALL ON FUNCTION public.ops_payment_totals() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ops_payment_totals() TO service_role;
CREATE FUNCTION public.require_manual_payment_decision() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF NEW.status='approved' AND OLD.status IS DISTINCT FROM 'approved' AND NEW.decided_by='auto-verify' THEN RAISE EXCEPTION 'Team review is required before payment approval'; END IF; RETURN NEW; END; $$;
CREATE TRIGGER require_manual_payment_decision BEFORE UPDATE ON public.payment_orders FOR EACH ROW EXECUTE FUNCTION public.require_manual_payment_decision();
CREATE INDEX IF NOT EXISTS payment_orders_user_status_history_idx ON public.payment_orders(user_id,status,decided_at DESC);
CREATE INDEX IF NOT EXISTS payment_orders_created_id_idx ON public.payment_orders(created_at DESC,id DESC);