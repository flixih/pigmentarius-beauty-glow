-- Online booking with deposits, time off, employee privacy, formulas. Apply exactly as written.

-- 1. Services: what online booking needs
ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS deposit_amount numeric NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0 AND deposit_amount <= 1500),
  ADD COLUMN IF NOT EXISTS duration_min int CHECK (duration_min BETWEEN 5 AND 480),
  ADD COLUMN IF NOT EXISTS price_label text,
  ADD COLUMN IF NOT EXISTS online boolean NOT NULL DEFAULT true;

UPDATE public.services s SET duration_min = v.m, price_label = v.p, deposit_amount = v.dep
FROM (VALUES
  ('57d777eb-d4ce-4e54-ad1c-aa3771a9157e'::uuid, 30, '$25 – $35', 0),
  ('1b13d0f0-2a98-4f70-bd78-8ebe7a0a9d9f', 60, 'Desde $65', 20),
  ('281c4626-911b-4d2f-be7a-89be561c83c7', 180, 'Desde $85', 20),
  ('b4a1a9e2-6c1e-5d2a-9f3b-0b0a1a9e2c01', 240, 'Desde $110', 20),
  ('8bf9375d-a654-4e49-9d9e-bb4f4a01ffdc', 60, '$75 – $150', 20),
  ('627563f8-a890-4012-897d-b811d2856c76', 90, 'Desde $85', 20),
  ('c649399f-30a2-4b28-a8e7-969547213f3a', 120, 'Desde $180', 20),
  ('10c7616c-df18-466a-9e5a-93f2e48c1aa5', 90, 'Desde $99', 20),
  ('9de6c725-cdd4-44e9-8112-bfe84b15a555', 120, 'Desde $270', 75),
  ('c44087b4-7439-4cf6-804f-a6b3cef2a3aa', 15, '$13', 0),
  ('b4a1a9e2-6c1e-5d2a-9f3b-0b0a1a9e2c02', 60, '$65', 0),
  ('f3e59847-1389-5dbe-a81c-33cf6b3eb1cc', 120, '$270', 75),
  ('b4a1a9e2-6c1e-5d2a-9f3b-0b0a1a9e2c03', 90, '$175', 75),
  ('73bd26c7-f095-4f0d-909d-a253f3a62e82', 120, '$175', 20),
  ('42b5c161-315a-4223-87b4-da2d2c8d2129', 15, 'Desde $50', 0),
  ('4369aed5-9a4e-41da-af26-720b94801f9b', 15, '$25', 0),
  ('581be707-7f46-4e00-a1e9-7ad0917af4b6', 15, '$25', 0),
  ('148d71e0-c18a-4a69-9658-e8a962674ee1', 15, '$30', 0),
  ('336b473b-f016-45c8-bc74-a9ac4a7a22a4', 60, 'Desde $150', 0),
  ('6797e7f1-3ebe-4a72-8447-1c0ad3ba1e81', 15, 'Desde $60', 0),
  ('80cb73ef-80d7-4830-9f5f-5c8cbd107649', 30, 'Desde $65', 0),
  ('3935dcb1-0eda-4eb1-a5ed-d61e7fe9198c', 60, '$25', 0),
  ('db7e67be-dcf4-430b-b4bf-34a34bcf1aeb', 60, '$45', 0),
  ('8dec4e59-3ca8-4d9d-b16e-1120af584e40', 60, '$60', 0)
) AS v(id, m, p, dep) WHERE s.id = v.id;

-- 2. Settings
ALTER TABLE public.settings
  ADD COLUMN IF NOT EXISTS texts_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS promos_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS second_visit_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS review_ask_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS closed_dates date[] NOT NULL DEFAULT '{2027-01-01,2027-01-05,2027-01-06,2027-01-07,2027-01-08,2027-01-09,2027-12-25}',
  ADD COLUMN IF NOT EXISTS capacity_week int NOT NULL DEFAULT 3 CHECK (capacity_week BETWEEN 1 AND 30),
  ADD COLUMN IF NOT EXISTS capacity_weekend int NOT NULL DEFAULT 6 CHECK (capacity_weekend BETWEEN 1 AND 30);
-- Both text switches stay off until the owner picks her messages; the connected number was blanked by hand to stop sending meanwhile.
UPDATE public.settings SET sms_from_number = '+17856293124' WHERE sms_from_number IS NULL;

-- 3. Online bookings: an unpaid one only holds the time until hold_until
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS hold_until timestamptz,
  ADD COLUMN IF NOT EXISTS booking_key text UNIQUE;
CREATE INDEX IF NOT EXISTS appointments_hold_idx ON public.appointments (hold_until) WHERE hold_until IS NOT NULL;

CREATE TABLE public.appointment_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('stripe', 'athmovil')),
  amount numeric NOT NULL CHECK (amount > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed')),
  external_id text UNIQUE,
  auth_token text,
  reference text,
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz
);
CREATE INDEX appointment_payments_appt_idx ON public.appointment_payments (appointment_id);
-- Server only: the panel reads paid deposits through team_payments.
REVOKE ALL ON public.appointment_payments FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.appointment_payments TO service_role;
ALTER TABLE public.appointment_payments ENABLE ROW LEVEL SECURITY;

-- 4. Prices of past visits: owner only. They came inside the imported notes, which employees read.
CREATE TABLE public.appointment_prices (
  appointment_id uuid PRIMARY KEY REFERENCES public.appointments(id) ON DELETE CASCADE,
  price numeric NOT NULL
);
REVOKE ALL ON public.appointment_prices FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.appointment_prices TO authenticated;
GRANT ALL ON public.appointment_prices TO service_role;
ALTER TABLE public.appointment_prices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read prices" ON public.appointment_prices FOR SELECT TO authenticated USING ((select public.is_admin()));
INSERT INTO public.appointment_prices (appointment_id, price)
  SELECT id, (substring(notes from '^Goldie: [^\n]*? · \$([0-9]+\.[0-9]{2})(?:\n|$)'))::numeric
  FROM public.appointments
  WHERE source->>'import' = 'goldie' AND notes ~ '^Goldie: [^\n]* · \$[0-9]+\.[0-9]{2}(\n|$)'
  ON CONFLICT DO NOTHING;
UPDATE public.appointments a SET notes = regexp_replace(a.notes, ' · \$[0-9]+\.[0-9]{2}(\n|$)', '\1')
  FROM public.appointment_prices p WHERE p.appointment_id = a.id;

-- 5. Time off and personal events (staff_id null = the whole salon)
CREATE TABLE public.time_off (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid REFERENCES public.staff(id) ON DELETE CASCADE,
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  kind text NOT NULL DEFAULT 'time_off' CHECK (kind IN ('time_off', 'personal')),
  note text,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_at > start_at)
);
CREATE INDEX time_off_range_idx ON public.time_off (start_at, end_at);
CREATE INDEX time_off_staff_idx ON public.time_off (staff_id);
REVOKE ALL ON public.time_off FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.time_off TO authenticated;
GRANT ALL ON public.time_off TO service_role;
ALTER TABLE public.time_off ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Team reads time off" ON public.time_off FOR SELECT TO authenticated USING ((select public.is_staff()));

-- 6. Colour and chemical formulas
CREATE TABLE public.client_formulas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 20000),
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX client_formulas_client_idx ON public.client_formulas (client_id, created_at DESC);
REVOKE ALL ON public.client_formulas FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.client_formulas TO authenticated;
GRANT ALL ON public.client_formulas TO service_role;
ALTER TABLE public.client_formulas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Team reads formulas" ON public.client_formulas FOR SELECT TO authenticated USING ((select public.is_staff()));
-- The client notes that came from Goldie are the formulas: they move here, where employees can read them.
INSERT INTO public.client_formulas (client_id, body, created_by, created_at)
  SELECT id, trim(notes), 'Goldie', coalesce(last_visit_at, created_at) FROM public.clients
  WHERE acq_source = 'goldie' AND length(trim(coalesce(notes, ''))) BETWEEN 1 AND 20000;
UPDATE public.clients c SET notes = NULL FROM public.client_formulas f
  WHERE f.client_id = c.id AND f.created_by = 'Goldie' AND c.acq_source = 'goldie';

-- Who does what (Goldie history and the owner's answers): only Windy does permanent makeup and microblading.
UPDATE public.staff SET services = v.s FROM (VALUES
  ('Windy', '{permanent_makeup,microblading,brows,cut,hair_color,keratin,facial,laser,waxing}'::text[]),
  ('Lía', '{cut,hair_color,keratin,facial,waxing}'),
  ('Iraida', '{cut}'),
  ('Génesis', '{cut,hair_color}'),
  ('Otras estilistas', '{cut,hair_color,keratin,waxing,laser,nails,facial,brows}')
) AS v(n, s) WHERE staff.name = v.n AND coalesce(array_length(staff.services, 1), 0) = 0;

-- 7. Privacy: employees lose direct access to clients and card requests, and read these views instead.
-- The views run as their owner on purpose (that is what hides the columns); each one filters by is_staff()
-- and only an owner gets phone, email, birthday and notes.
DROP POLICY IF EXISTS "Team reads clients" ON public.clients;
CREATE POLICY "Owners read clients" ON public.clients FOR SELECT TO authenticated USING ((select public.is_admin()));
DROP POLICY IF EXISTS "Team reads card requests" ON public.card_requests;
CREATE POLICY "Owners read card requests" ON public.card_requests FOR SELECT TO authenticated USING ((select public.is_admin()));

CREATE VIEW public.team_clients WITH (security_barrier = true) AS
  SELECT c.id, c.first_name, c.last_name, c.language, c.wants_conversation, c.sms_opt_in, c.sms_opted_out_at, c.source,
    c.first_visit_at, c.last_visit_at, c.visit_count, c.stamps, c.created_at, c.card_token, c.referral_code, c.wants_openings,
    CASE WHEN (select public.is_admin()) THEN c.phone END AS phone,
    CASE WHEN (select public.is_admin()) THEN c.email END AS email,
    CASE WHEN (select public.is_admin()) THEN c.birthday_month END AS birthday_month,
    CASE WHEN (select public.is_admin()) THEN c.notes END AS notes
  FROM public.clients c WHERE (select public.is_staff());

CREATE VIEW public.team_card_requests WITH (security_barrier = true) AS
  SELECT r.id, r.first_name, r.last_name, right(r.phone, 4) AS phone_last4, r.status, r.created_at, r.existing_client_id,
    e.first_name AS existing_first_name, e.last_name AS existing_last_name
  FROM public.card_requests r LEFT JOIN public.clients e ON e.id = r.existing_client_id
  WHERE (select public.is_staff());

CREATE VIEW public.team_payments WITH (security_barrier = true) AS
  SELECT p.appointment_id, p.provider, p.paid_at,
    CASE WHEN (select public.is_admin()) THEN p.amount END AS amount,
    CASE WHEN (select public.is_admin()) THEN p.reference END AS reference
  FROM public.appointment_payments p WHERE p.status = 'paid' AND (select public.is_staff());

-- Read only, and never for visitors: these views skip row security, so no write may pass through them.
REVOKE ALL ON public.team_clients, public.team_card_requests, public.team_payments FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.team_clients, public.team_card_requests, public.team_payments TO authenticated;
GRANT SELECT ON public.team_clients, public.team_card_requests, public.team_payments TO service_role;

NOTIFY pgrst, 'reload schema';
