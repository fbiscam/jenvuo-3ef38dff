CREATE TABLE public.gold_signal_trades (
  id text PRIMARY KEY,
  entry_at timestamptz NOT NULL,
  result text NOT NULL,
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX gold_signal_trades_entry_at_idx ON public.gold_signal_trades (entry_at DESC, id);
CREATE INDEX gold_signal_trades_open_idx ON public.gold_signal_trades (entry_at) WHERE result = 'Open';
GRANT ALL ON public.gold_signal_trades TO service_role;
ALTER TABLE public.gold_signal_trades ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.gold_signal_trades IS 'Permanent archive of XAU/USD 30M Signals trades; service-only, never pruned. The public page reads the last 3 months through server code.';