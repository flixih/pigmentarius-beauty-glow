CREATE TABLE public.wallet_cards (
  brand text PRIMARY KEY,
  card_name text NOT NULL DEFAULT 'Club Pigmentarius',
  business_name text NOT NULL DEFAULT 'Pigmentarius Hair & Brow Salon',
  logo_has_name boolean NOT NULL DEFAULT true,
  background_color text NOT NULL DEFAULT '#40102B',
  label_color text NOT NULL DEFAULT '#E0B25A',
  text_color text NOT NULL DEFAULT '#F8EFE4',
  images jsonb NOT NULL DEFAULT '{}'::jsonb,
  terms text NOT NULL DEFAULT 'El salón puede cambiar o terminar este programa en cualquier momento. Se da un sello solo por una visita registrada por el equipo del salón. Esto no afecta tus derechos legales.',
  website text NOT NULL DEFAULT 'https://pigmentariuspr.com',
  locations jsonb NOT NULL DEFAULT '[]'::jsonb,
  lock_text text NOT NULL DEFAULT 'Estás cerca del salón. Enseña tu tarjeta para tu sello.',
  review_url text NOT NULL DEFAULT '',
  ask_review boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.wallet_cards TO authenticated;
GRANT ALL ON public.wallet_cards TO service_role;
ALTER TABLE public.wallet_cards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read wallet cards" ON public.wallet_cards FOR SELECT TO authenticated USING ((SELECT public.is_admin()));
COMMENT ON TABLE public.wallet_cards IS 'Design of the Apple/Google Wallet card, one row per business (brand). Written only by admin-api so installed cards are refreshed.';

INSERT INTO public.wallet_cards (brand, locations)
SELECT 'pigmentarius', jsonb_build_array(jsonb_build_object(
  'name', 'Pigmentarius Hair & Brow Salon', 'address', COALESCE((SELECT salon_address FROM public.settings LIMIT 1), ''), 'lat', NULL, 'lng', NULL));