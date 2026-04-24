
-- Call logs table
CREATE TABLE public.call_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  filename TEXT,
  decision TEXT NOT NULL CHECK (decision IN ('ALLOW','BLOCK')),
  confidence DOUBLE PRECISION NOT NULL,
  latency_ms INTEGER NOT NULL,
  reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
  features JSONB NOT NULL DEFAULT '{}'::jsonb,
  audio_path TEXT,
  source TEXT NOT NULL DEFAULT 'upload'
);

ALTER TABLE public.call_logs ENABLE ROW LEVEL SECURITY;

-- Public demo: anyone can read and insert logs
CREATE POLICY "Anyone can read call logs"
  ON public.call_logs FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert call logs"
  ON public.call_logs FOR INSERT
  WITH CHECK (true);

CREATE INDEX call_logs_created_at_idx ON public.call_logs (created_at DESC);

-- Storage bucket for uploaded audio (public for demo playback)
INSERT INTO storage.buckets (id, name, public)
VALUES ('call-audio', 'call-audio', true);

CREATE POLICY "Public read call-audio"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'call-audio');

CREATE POLICY "Public upload call-audio"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'call-audio');
