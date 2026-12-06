CREATE TABLE public.bot_remote_settings (
 id integer PRIMARY KEY DEFAULT 1 CHECK (id=1),
 admin_halt boolean NOT NULL DEFAULT false,
 close_positions boolean NOT NULL DEFAULT false,
 btc_weekends boolean NOT NULL DEFAULT true,
 news_shield boolean NOT NULL DEFAULT true,
 pro_target_pct numeric NOT NULL DEFAULT 1 CHECK (pro_target_pct BETWEEN 0.1 AND 2),
 elite_target_pct numeric NOT NULL DEFAULT 1.5 CHECK (elite_target_pct BETWEEN 0.1 AND 2),
 ultra_target_pct numeric NOT NULL DEFAULT 2 CHECK (ultra_target_pct BETWEEN 0.1 AND 2),
 eur_risk_pct numeric NOT NULL DEFAULT 1.5 CHECK (eur_risk_pct BETWEEN 0.1 AND 1.5),
 loss_guard_pct numeric NOT NULL DEFAULT 4.5 CHECK (loss_guard_pct BETWEEN 0.1 AND 4.5),
 gold_max_sl numeric NOT NULL DEFAULT 6.5 CHECK (gold_max_sl BETWEEN 2.5 AND 6.5),
 btc_max_sl numeric NOT NULL DEFAULT 350 CHECK (btc_max_sl BETWEEN 150 AND 350),
 eur_max_sl_pips numeric NOT NULL DEFAULT 18 CHECK (eur_max_sl_pips BETWEEN 8 AND 18),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.bot_remote_settings TO authenticated;
GRANT ALL ON public.bot_remote_settings TO service_role;
ALTER TABLE public.bot_remote_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY bot_settings_admin_read ON public.bot_remote_settings FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY bot_settings_admin_update ON public.bot_remote_settings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
INSERT INTO public.bot_remote_settings(id) VALUES(1);
CREATE TABLE public.bot_license_controls (
 license_id uuid PRIMARY KEY REFERENCES public.mt5_licenses(id) ON DELETE CASCADE,
 admin_halt boolean NOT NULL DEFAULT false,
 close_positions boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bot_license_controls TO authenticated;
GRANT ALL ON public.bot_license_controls TO service_role;
ALTER TABLE public.bot_license_controls ENABLE ROW LEVEL SECURITY;
CREATE POLICY bot_license_controls_admin ON public.bot_license_controls FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
COMMENT ON TABLE public.bot_remote_settings IS 'Versioned v8.08 EA settings; legacy customer binaries do not consume these controls.';