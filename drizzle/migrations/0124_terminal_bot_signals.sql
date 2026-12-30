CREATE TABLE public.terminal_bot_signals (
  key text PRIMARY KEY,
  payload jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.terminal_bot_signals TO service_role;
ALTER TABLE public.terminal_bot_signals ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.terminal_bot_signals IS 'Service-only: latest Terminal trade snapshot read by the MT5 copier endpoint. No policies on purpose.';