CREATE TABLE public.card_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  secret text UNIQUE NOT NULL,
  first_name text,
  last_name text,
  phone text NOT NULL,
  email text,
  language text,
  wants_conversation text,
  birthday_month int,
  consent boolean DEFAULT false,
  wants_openings boolean DEFAULT false,
  ref text,
  attribution jsonb,
  status text NOT NULL DEFAULT 'pending' CONSTRAINT card_requests_status_check CHECK (status IN ('pending','approved','rejected','expired')),
  client_id uuid CONSTRAINT card_requests_client_id_fkey REFERENCES public.clients(id),
  existing_client_id uuid CONSTRAINT card_requests_existing_client_id_fkey REFERENCES public.clients(id),
  created_at timestamptz DEFAULT now(),
  decided_at timestamptz,
  decided_by text
);
CREATE INDEX card_requests_status_created_idx ON public.card_requests (status, created_at);
CREATE INDEX card_requests_phone_idx ON public.card_requests (phone);
CREATE INDEX card_requests_client_id_idx ON public.card_requests (client_id);
CREATE INDEX card_requests_existing_client_id_idx ON public.card_requests (existing_client_id);
GRANT SELECT ON public.card_requests TO authenticated;
GRANT ALL ON public.card_requests TO service_role;
ALTER TABLE public.card_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Team reads card requests" ON public.card_requests FOR SELECT TO authenticated USING ((select public.is_staff()));