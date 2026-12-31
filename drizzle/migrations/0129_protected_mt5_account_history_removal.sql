CREATE OR REPLACE FUNCTION public.remove_inactive_mt5_account(_owner uuid, _account text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF _owner IS NULL OR _account !~ '^\d{3,20}$' THEN RETURN jsonb_build_object('ok',false,'error','Invalid account.'); END IF;
 PERFORM id FROM mt5_licenses WHERE user_id=_owner ORDER BY id FOR UPDATE;
 IF EXISTS(SELECT 1 FROM mt5_licenses l WHERE l.user_id=_owner AND l.revoked_at IS NULL AND (CASE WHEN l.mt5_account LIKE '%#%' THEN split_part(l.mt5_account,'#',2) ELSE CASE WHEN l.mt5_account !~ '[.:]' THEN l.mt5_account ELSE NULL END END = _account OR (l.mt5_account ~ '[.:]' AND split_part(l.mt5_account,'#',2)='' AND (SELECT r.mt5_account FROM mt5_bot_reports r WHERE r.user_id=_owner AND r.license_id=l.id ORDER BY r.updated_at DESC,r.day DESC LIMIT 1)=_account))) THEN RETURN jsonb_build_object('ok',false,'error','This account is linked to JX Bot. Remove its IP on the JX Bot page first.'); END IF;
 IF EXISTS(SELECT 1 FROM mt5_bot_reports WHERE user_id=_owner AND mt5_account=_account AND updated_at>now()-interval '3 minutes') OR EXISTS(SELECT 1 FROM mt5_bot_sessions WHERE user_id=_owner AND mt5_account=_account AND ended_at IS NULL AND last_seen_at>now()-interval '3 minutes') OR EXISTS(SELECT 1 FROM mt5_copier_trades WHERE user_id=_owner AND mt5_account=_account AND status='open' AND updated_at>now()-interval '3 minutes') THEN RETURN jsonb_build_object('ok',false,'error','This account is recently active. Stop JX Bot and wait three minutes before removing it.'); END IF;
 IF NOT EXISTS(SELECT 1 FROM mt5_bot_reports WHERE user_id=_owner AND mt5_account=_account) AND NOT EXISTS(SELECT 1 FROM mt5_bot_sessions WHERE user_id=_owner AND mt5_account=_account) AND NOT EXISTS(SELECT 1 FROM mt5_copier_trades WHERE user_id=_owner AND mt5_account=_account) THEN RETURN jsonb_build_object('ok',false,'error','Account not found.'); END IF;
 DELETE FROM mt5_copier_trades WHERE user_id=_owner AND mt5_account=_account;
 DELETE FROM mt5_bot_reports WHERE user_id=_owner AND mt5_account=_account;
 DELETE FROM mt5_bot_sessions WHERE user_id=_owner AND mt5_account=_account;
 RETURN jsonb_build_object('ok',true);
END $$;
REVOKE ALL ON FUNCTION public.remove_inactive_mt5_account(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.remove_inactive_mt5_account(uuid,text) TO service_role;