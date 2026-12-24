
## SEO/AEO rules
- `scripts/seo-data.mjs` is the single source of truth for business facts (name, address, phone, hours, rating, services, FAQ). Run `node scripts/build-static.mjs` after any change: it regenerates index.html (static fallback + JSON-LD), the static pages in public/<slug>/, sitemap.xml, robots.txt, llms.txt and llms-full.txt so they never drift.
- Hours are Tuesday–Saturday 9:00–17:00; domain is https://pigmentariuspr.com — keep React copy (Footer, ContactSection) consistent with seo-data.
- No superlative claims ("el mejor", "#1") or invented prices/medical guarantees without a citable source; prices are "Llama para precios y consulta".
- Static SEO pages must not use React route names (/tienda, /servicios, legal routes stay React).

## Club / SMS rules
- Every outgoing text goes through `sendSms()` in `supabase/functions/_shared/sms.ts`; never call Twilio from anywhere else — consent, allowed hours, the marketing limit and the queue are enforced only there.
- The public never touches club tables: `/club` and `/reservar` post to the `club-public` function; club tables are readable only by panel accounts (emails in `admins`) — keeps client phone numbers unreadable from the browser.
- Panel accounts have a role in `admins.role`: `public.is_admin()` is true only for 'owner', `public.is_staff()` for owner or staff. Staff get SELECT-only policies on clients, appointments, services, staff, rewards, feedback and checkins, nothing on settings, admins, sms_messages or sms_templates, and write only through the `STAFF_ACTIONS` list in `admin-api`; every other function uses `requireAdmin()` (owners only) — the UI role check only picks the screen, the server enforces it.
- `/equipo` (team dashboard, `src/pages/Equipo.tsx` + `src/components/equipo/`) reuses the `/admin` components inside `TeamMode`; shared components must not read `settings`/`sms_messages` or write tables directly when `TeamMode` is true — use `admin-api` actions so they work for staff. Its styles live in `components/equipo/equipo.css` and its install tags are added only on that route, so the public site stays light.
- `/equipo` is laid out like Goldie (the app the salon used before) so the team needs no training: ☰ menu, month at the top, stylists across, hours down, service-coloured blocks, "Hoy" and a round "+" at the bottom (`components/equipo/Calendario.tsx`). Each service's Goldie colour and usual length live in `src/lib/look.ts`; add new services there.
- Admin writes that carry business rules (status changes, visits, stamps, rewards, campaigns) go through the `admin-api` function, not direct table updates — keeps counters and reward codes consistent.
- Every visit is recorded by `complete()` in `admin-api` (stamp, visit count, second-visit, loyalty and referral rewards); new ways to finish a visit (e.g. approving a salon check-in) call it instead of repeating the logic — keeps stamps and rewards from being given twice.
- A Club card is created only by staff approving a `card_requests` row in `admin-api` (`card_request_approve`); `/club` never creates clients and never texts the card; the browser gets the `card_token` only through `club-public` `request_status` with the request secret — the in-person approval is what proves the phone is hers.
- Public pages identify a client only by her `card_token` (`/t/:token`, `club-public` action `card`), never by phone, and the response carries no phone, last name or notes.
- Google Wallet lives only in `supabase/functions/_shared/wallet.ts`: `syncWallet()` is called at the end of `complete()` and after reward changes in `admin-api`, and returns silently when the `GOOGLE_WALLET_*` secrets are missing or Google fails — a stamp never waits on Google.
- The owner questionnaire's sections and questions live in `src/lib/intake.ts` (used by `/preguntas` and by the readable answers in Ajustes); it reads and writes only through `club-public` actions keyed by `settings.intake_token` and never writes settings.
- Ad/link attribution lives in `src/lib/attribution.ts` (localStorage `pig_src`); no cookies or pixels.
- Timed flows live in `sms-cron` (scheduled job `pigmentarius-sms-flows`); add new timed flows there instead of creating more schedules.
- Text wording lives in the `sms_templates` table, not in code — staff edit it from the panel. Keep each text under ~140 characters with no emojis: `toGsm()` in `_shared/sms.ts` strips emojis and á/í/ó/ú at send time so every text stays one 160-character segment (half the cost of a 70-character Unicode segment).
- Static landing pages (public/<slug>/) are the ad and search landing pages: every booking link carries `data-book` so ad tags (utm_*, gclid, fbclid) pass through to /reservar.

## Design rules (keep it simple and usable, like a good salon site)
- Palette in `src/index.css`: deep berry `--berry` / `--berry-deep`, warm cream `--cream` / `--paper`, text `--ink`, buttons `--pink`, small gold details `--gold` (on dark) / `--gold-dark` (on light). Sections alternate with `.sec-dark`, `.sec-light`, `.sec-paper`; inside them use `var(--fg)`, `var(--fg2)`, `var(--rule)`.
- Type: headings use `.display` (Fraunces, soft, weight 600, normal case; the `<em>` inside is the italic accent), small labels use `.kicker`, body is Hanken Grotesk. Fonts are self-hosted in `src/assets/fonts`.
- Every section follows the same familiar shape: kicker, heading, content, one clear button. Buttons are `.btn` (pink) and `.btn-line` (outline); round `.arrow` buttons move the carousels (`src/components/Carousel.tsx`).
- No experiments: no scroll-jacking or pinned sections, no cursor-following elements, no giant overlapping type, no colour changes on scroll. Motion is only `.settle` (elements ease in once) plus small hover/press feedback, and it must respect prefers-reduced-motion.
- Photos are the salon's real work (`src/assets/look/*.webp` for the gallery). Never use stock or AI-generated images as if they were the salon's work, and never alter the hair in a client photo.
- Home content (service cards, reviews, hours, facts) is edited in `src/lib/home-content.ts`; keep facts in sync with `scripts/seo-data.mjs`.
- `.btn`/`.tlink` set `display`, so never combine them with Tailwind `hidden`/`md:hidden` on the same element — wrap them instead.
