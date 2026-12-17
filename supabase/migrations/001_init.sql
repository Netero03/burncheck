-- Daily LLM spend tracker (UTC date key)
CREATE TABLE IF NOT EXISTS public.daily_llm_usage (
  usage_date DATE PRIMARY KEY,
  spent_usd NUMERIC(10, 6) NOT NULL DEFAULT 0,
  request_count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Hourly rate-limit buckets keyed by SHA-256 hashed IP (no raw IPs stored)
CREATE TABLE IF NOT EXISTS public.intake_rate_limits (
  bucket_key TEXT PRIMARY KEY,
  window_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  request_count INTEGER NOT NULL DEFAULT 0
);

-- Atomic pre-call budget reservation (prevents concurrent calls from racing past $5/day)
CREATE OR REPLACE FUNCTION public.reserve_llm_budget(
  p_usage_date DATE,
  p_reserve_usd NUMERIC,
  p_cap_usd NUMERIC
)
RETURNS TABLE(allowed BOOLEAN, new_spent_usd NUMERIC)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_spent NUMERIC;
BEGIN
  INSERT INTO public.daily_llm_usage (usage_date, spent_usd, request_count)
  VALUES (p_usage_date, 0, 0)
  ON CONFLICT (usage_date) DO NOTHING;

  UPDATE public.daily_llm_usage
  SET spent_usd = spent_usd + p_reserve_usd,
      request_count = request_count + 1,
      updated_at = now()
  WHERE usage_date = p_usage_date
    AND spent_usd + p_reserve_usd <= p_cap_usd
  RETURNING spent_usd INTO v_spent;

  IF FOUND THEN
    RETURN QUERY SELECT TRUE, v_spent;
  ELSE
    SELECT spent_usd INTO v_spent
    FROM public.daily_llm_usage
    WHERE usage_date = p_usage_date;
    RETURN QUERY SELECT FALSE, COALESCE(v_spent, 0);
  END IF;
END;
$$;

-- Reconcile reservation down to actual billed token cost after LLM returns
CREATE OR REPLACE FUNCTION public.reconcile_llm_budget(
  p_usage_date DATE,
  p_delta_usd NUMERIC
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.daily_llm_usage
  SET spent_usd = GREATEST(0, spent_usd + p_delta_usd),
      updated_at = now()
  WHERE usage_date = p_usage_date;
END;
$$;

-- Atomic per-IP rate limiter (fixed window)
CREATE OR REPLACE FUNCTION public.check_ip_rate_limit(
  p_bucket_key TEXT,
  p_max_requests INTEGER,
  p_window_seconds INTEGER
)
RETURNS TABLE(allowed BOOLEAN, current_count INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  INSERT INTO public.intake_rate_limits (bucket_key, window_start, request_count)
  VALUES (p_bucket_key, now(), 1)
  ON CONFLICT (bucket_key) DO UPDATE
  SET window_start = CASE
        WHEN public.intake_rate_limits.window_start < now() - make_interval(secs => p_window_seconds)
        THEN now()
        ELSE public.intake_rate_limits.window_start
      END,
      request_count = CASE
        WHEN public.intake_rate_limits.window_start < now() - make_interval(secs => p_window_seconds)
        THEN 1
        ELSE public.intake_rate_limits.request_count + 1
      END
  RETURNING request_count INTO v_count;

  RETURN QUERY SELECT (v_count <= p_max_requests), v_count;
END;
$$;