CREATE TABLE public.apple_pass_identity (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  provider_name text NOT NULL DEFAULT 'FlixIH',
  provider_address text,
  provider_phone text,
  provider_email text,
  pass_type_id text NOT NULL DEFAULT 'pass.com.flixih.loyalty',
  team_id text NOT NULL DEFAULT '52AQ2PRW7F',
  private_key text,
  csr_pem text,
  key_created_at timestamptz,
  cert_pem text,
  cert_expires_at timestamptz,
  cert_uploaded_at timestamptz,
  last_push_at timestamptz,
  last_push_status text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.apple_pass_identity TO service_role;
ALTER TABLE public.apple_pass_identity ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.apple_pass_identity IS 'Apple Wallet signing identity (the pass provider). Server only: RLS on, no policies.';
INSERT INTO public.apple_pass_identity (id) VALUES (true);

CREATE TABLE public.apple_passes (
  serial text PRIMARY KEY DEFAULT replace((gen_random_uuid())::text || (gen_random_uuid())::text, '-', ''),
  client_id uuid NOT NULL UNIQUE REFERENCES public.clients(id) ON DELETE CASCADE,
  brand text NOT NULL DEFAULT 'pigmentarius',
  auth_token text NOT NULL DEFAULT replace((gen_random_uuid())::text || (gen_random_uuid())::text, '-', ''),
  scan_code text NOT NULL UNIQUE DEFAULT replace((gen_random_uuid())::text || (gen_random_uuid())::text, '-', ''),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.apple_passes TO service_role;
ALTER TABLE public.apple_passes ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.apple_passes IS 'One Apple Wallet stamp card per client. Server only: RLS on, no policies.';

CREATE TABLE public.apple_devices (
  device_id text NOT NULL,
  serial text NOT NULL REFERENCES public.apple_passes(serial) ON DELETE CASCADE,
  push_token text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (device_id, serial)
);
CREATE INDEX apple_devices_serial_idx ON public.apple_devices (serial);
GRANT ALL ON public.apple_devices TO service_role;
ALTER TABLE public.apple_devices ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.apple_devices IS 'Phones registered for Apple Wallet card updates. Server only: RLS on, no policies.';