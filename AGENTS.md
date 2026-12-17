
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
