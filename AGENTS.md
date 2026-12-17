
## SEO/AEO rules
- `scripts/seo-data.mjs` is the single source of truth for business facts (name, address, phone, hours, rating, services, FAQ). Run `node scripts/build-static.mjs` after any change: it regenerates index.html (static fallback + JSON-LD), the static pages in public/<slug>/, sitemap.xml, robots.txt, llms.txt and llms-full.txt so they never drift.
- Hours are Tuesday–Saturday 9:00–17:00; domain is https://pigmentariuspr.com — keep React copy (Footer, ContactSection) consistent with seo-data.
- No superlative claims ("el mejor", "#1") or invented prices/medical guarantees without a citable source; prices are "Llama para precios y consulta".
- Static SEO pages must not use React route names (/tienda, /servicios, legal routes stay React).

## Club / SMS rules
- Every outgoing text goes through `sendSms()` in `supabase/functions/_shared/sms.ts`; never call Twilio from anywhere else — consent, allowed hours, the marketing limit and the queue are enforced only there.
- The public never touches club tables: `/club` and `/reservar` post to the `club-public` function; all club tables are admin-only via `public.is_admin()` (emails in `admins`) — keeps client phone numbers unreadable from the browser.
- Admin writes that carry business rules (status changes, visits, stamps, rewards, campaigns) go through the `admin-api` function, not direct table updates — keeps counters and reward codes consistent.
- Timed flows live in `sms-cron` (scheduled job `pigmentarius-sms-flows`); add new timed flows there instead of creating more schedules.
- Text wording lives in the `sms_templates` table, not in code — staff edit it from the panel.

## Design rules ("Pigmento" — the home page is a magazine cover)
- Tokens live in `src/index.css`: paper `--cream`, ink `--ink`, one accent `--pink` (#C2186B), hairlines `--line`, black `--night`, card `--teal`. No gold, no gradients on text, no glows, no glass blur — the colour on the page comes from the hair in the photos.
- Type: `.display` / `.font-serif` = Bodoni Moda (28px and up only), body = Hanken Grotesk; both self-hosted in `src/assets/fonts` (no Google Fonts import). Emphasis inside a heading is `<em>` in ink, never pink.
- Never add: eyebrow labels above headings, pill tags on photos, same-size card grids, emoji as icons, floating/looping decoration, fade-up on every section. Photos are sharp (2px radius, no shadow); use `.btn`, `.btn-line`, `.tlink` for actions.
- Home content (cover photos, service rows, lookbook order, reviews, hours) is edited in `src/lib/home-content.ts`, not inside components — keep facts there in sync with `scripts/seo-data.mjs`.
- Motion: only transform/opacity/clip-path with `--ease-out`; one intro on the cover (once per session); hover effects only inside `@media (hover: hover) and (pointer: fine)`; respect prefers-reduced-motion.
- `.btn`/`.tlink` set `display`, so never combine them with Tailwind `hidden`/`md:hidden` on the same element — wrap them instead.
