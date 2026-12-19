-- Saved reports & lead capture table
CREATE TABLE IF NOT EXISTS public.reports (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  company_name TEXT,
  role TEXT,
  spend_band TEXT,
  report_type TEXT NOT NULL DEFAULT 'full_report'
    CHECK (report_type IN ('full_report', 'price_drop_alert')),
  wants_call BOOLEAN NOT NULL DEFAULT FALSE,
  savings_band TEXT NOT NULL
    CHECK (savings_band IN ('low_already_efficient', 'moderate', 'high_meterline_cta')),
  total_baseline_monthly NUMERIC(12, 2) NOT NULL,
  total_optimized_monthly NUMERIC(12, 2) NOT NULL,
  total_monthly_savings NUMERIC(12, 2) NOT NULL,
  total_annual_savings NUMERIC(12, 2) NOT NULL,
  -- Strictly non-PII payload (never store email, company_name, role, or IP here)
  workload_lines_json JSONB NOT NULL,
  report_json JSONB NOT NULL,
  email_sent BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row Level Security with no public anon policies.
-- Reads and writes go exclusively through server-side routes using the service role key,
-- so email/company_name can never be queried directly from the browser.
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_reports_created_at
  ON public.reports (created_at DESC);