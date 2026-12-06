
CREATE TABLE IF NOT EXISTS public.generated_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  report_type TEXT NOT NULL
    CHECK (report_type IN ('orders', 'payments', 'operations')),
  start_date DATE,
  end_date DATE,
  report_data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT generated_reports_valid_date_range
    CHECK (
      start_date IS NULL
      OR end_date IS NULL
      OR start_date <= end_date
    )
);

CREATE INDEX IF NOT EXISTS generated_reports_user_created_idx
ON public.generated_reports (user_id, created_at DESC);

ALTER TABLE public.generated_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own reports"
ON public.generated_reports
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own reports"
ON public.generated_reports
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own reports"
ON public.generated_reports
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

REVOKE ALL ON TABLE public.generated_reports FROM anon;

GRANT SELECT, INSERT, DELETE
ON TABLE public.generated_reports
TO authenticated;

REVOKE TRUNCATE, TRIGGER, REFERENCES
ON TABLE public.generated_reports
FROM anon, authenticated;
