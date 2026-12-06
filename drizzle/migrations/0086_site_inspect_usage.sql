CREATE TABLE public.site_inspect_usage (
  user_id uuid NOT NULL,
  day date NOT NULL DEFAULT (now() AT TIME ZONE 'utc')::date,
  count integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
GRANT ALL ON public.site_inspect_usage TO service_role;
ALTER TABLE public.site_inspect_usage ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.bump_site_inspect(_user_id uuid, _limit integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _n integer;
BEGIN
  INSERT INTO public.site_inspect_usage(user_id, day, count)
  VALUES (_user_id, (now() AT TIME ZONE 'utc')::date, 1)
  ON CONFLICT (user_id, day) DO UPDATE SET count = site_inspect_usage.count + 1
  RETURNING count INTO _n;
  RETURN _n <= _limit;
END $$;
REVOKE EXECUTE ON FUNCTION public.bump_site_inspect(uuid, integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bump_site_inspect(uuid, integer) TO service_role;