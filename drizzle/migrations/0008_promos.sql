-- Promotions with one shared code (MARTES10): valid in online booking and for walk-ins. Apply exactly as written.
CREATE TABLE public.promos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9]{3,16}$'),
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
  value numeric NOT NULL CHECK (value > 0 AND value <= 1500),
  value_type text NOT NULL DEFAULT 'amount' CHECK (value_type IN ('amount', 'percent')),
  days int[] NOT NULL DEFAULT '{}' CHECK (days <@ ARRAY[0,1,2,3,4,5,6]),
  service_ids uuid[] NOT NULL DEFAULT '{}',
  starts_on date,
  ends_on date,
  once_per_client boolean NOT NULL DEFAULT true,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (value_type = 'amount' OR value <= 100),
  CHECK (starts_on IS NULL OR ends_on IS NULL OR ends_on >= starts_on)
);
REVOKE ALL ON public.promos FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.promos TO authenticated;
GRANT ALL ON public.promos TO service_role;
ALTER TABLE public.promos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Team reads promos" ON public.promos FOR SELECT TO authenticated USING ((select public.is_staff()));
CREATE POLICY "Owners insert promos" ON public.promos FOR INSERT TO authenticated WITH CHECK ((select public.is_admin()));
CREATE POLICY "Owners update promos" ON public.promos FOR UPDATE TO authenticated USING ((select public.is_admin())) WITH CHECK ((select public.is_admin()));
CREATE POLICY "Owners delete promos" ON public.promos FOR DELETE TO authenticated USING ((select public.is_admin()));

ALTER TABLE public.appointments ADD COLUMN promo_id uuid REFERENCES public.promos(id) ON DELETE SET NULL;
CREATE INDEX appointments_promo_idx ON public.appointments (promo_id) WHERE promo_id IS NOT NULL;

NOTIFY pgrst, 'reload schema';
